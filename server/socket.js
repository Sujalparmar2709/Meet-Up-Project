import { verifyToken } from "@clerk/express";
import { sql } from "./config/db.js";
import { MAX_MEETING_PARTICIPANTS } from "./config/limits.js";

// RoomId -> Map<SocketId, Participant>. This remains process-local, matching the
// current single-server Socket.IO deployment.
const rooms = new Map();
const pendingDisconnects = new Map();
const RECONNECT_GRACE_MS = 8000;
const MAX_CHAT_MESSAGE_LENGTH = 4000;
const allowedReactions = new Set(["👍", "❤️", "😂", "👏"]);

const getRoomParticipant = (socket, roomId) => {
    if (!roomId || !socket.rooms.has(roomId)) return null;
    return rooms.get(roomId)?.get(socket.id) || null;
};

export function setupSocketIO(io) {
    const allowedOrigins = (process.env.ORIGINS || "")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);

    io.use(async (socket, next) => {
        const token = socket.handshake.auth?.token;
        if (!token || !process.env.CLERK_SECRET_KEY) {
            return next(new Error("Authentication required"));
        }

        try {
            const verifiedToken = await verifyToken(token, {
                secretKey: process.env.CLERK_SECRET_KEY,
                ...(allowedOrigins.length ? { authorizedParties: allowedOrigins } : {}),
            });
            if (!verifiedToken.sub) return next(new Error("Invalid authentication token"));

            socket.data.userId = verifiedToken.sub;
            next();
        } catch (error) {
            console.warn("Rejected unauthenticated socket connection:", error.message);
            next(new Error("Authentication failed"));
        }
    });

    io.on("connection", (socket) => {
        let currentRoomId = null;
        let currentUser = null;

        const leaveRoom = async (roomId, { notify = true } = {}) => {
            const roomParticipants = rooms.get(roomId);
            const participant = roomParticipants?.get(socket.id);
            if (!participant) return;

            try {
                if (participant.attendanceId) {
                    await sql`
                        UPDATE meeting_participants
                        SET left_at = NOW()
                        WHERE id = ${participant.attendanceId} AND left_at IS NULL
                    `;
                }
            } catch (error) {
                console.error("Could not save participant leave time:", error);
            }

            roomParticipants.delete(socket.id);
            if (roomParticipants.size === 0) rooms.delete(roomId);
            else if (notify) socket.to(roomId).emit("user-left", { socketId: socket.id, user: participant });
            await socket.leave(roomId);
            if (currentRoomId === roomId) {
                currentRoomId = null;
                currentUser = null;
            }
        };

        socket.on("join-room", async ({ roomId, audioEnabled = true, videoEnabled = true } = {}) => {
            if (typeof roomId !== "string" || !/^[a-z]{3}(?:-[a-z]{3}){2}$/.test(roomId)) {
                socket.emit("meeting-ended", { message: "Invalid meeting code." });
                return;
            }

            if (currentRoomId) {
                if (currentRoomId === roomId && getRoomParticipant(socket, roomId)) return;
                socket.emit("meeting-ended", { message: "This connection is already in a meeting." });
                return;
            }

            try {
                const [meetings, users] = await Promise.all([
                    sql`SELECT id, host_id, status FROM meetings WHERE meeting_id = ${roomId}`,
                    sql`SELECT id, name, image, plan FROM users WHERE id = ${socket.data.userId}`,
                ]);
                if (!users.length) {
                    socket.emit("meeting-ended", { message: "Your account is not ready. Refresh and try again." });
                    return;
                }
                if (!meetings.length) {
                    socket.emit("meeting-ended", { message: "Meeting not found." });
                    return;
                }

                const meeting = meetings[0];
                if (meeting.status === "ended") {
                    socket.emit("meeting-ended", { message: "This meeting has ended." });
                    return;
                }

                const maxParticipants = MAX_MEETING_PARTICIPANTS;
                const roomParticipants = rooms.get(roomId) || new Map();
                const previousSocket = Array.from(roomParticipants.entries()).find(
                    ([participantSocketId, participant]) =>
                        participantSocketId !== socket.id &&
                        participant.userId === socket.data.userId &&
                        pendingDisconnects.has(participantSocketId),
                );

                if (roomParticipants.size - (previousSocket ? 1 : 0) >= maxParticipants) {
                    socket.emit("meeting-ended", {
                        message: `Meeting capacity limit reached (max ${maxParticipants} participants per meeting).`,
                    });
                    return;
                }

                let replacedSocketId = null;
                let reconnectAttendanceId = null;
                if (previousSocket) {
                    replacedSocketId = previousSocket[0];
                    reconnectAttendanceId = previousSocket[1].attendanceId;
                    clearTimeout(pendingDisconnects.get(replacedSocketId));
                    pendingDisconnects.delete(replacedSocketId);
                    roomParticipants.delete(replacedSocketId);
                }

                const existingUsers = Array.from(roomParticipants.values());
                const activeAttendanceIds = new Set(
                    existingUsers.map((participant) => participant.attendanceId).filter(Boolean),
                );
                const openAttendanceRows = replacedSocketId
                    ? [{ id: reconnectAttendanceId }]
                    : await sql`
                        SELECT id FROM meeting_participants
                        WHERE meeting_id = ${meeting.id} AND user_id = ${socket.data.userId} AND left_at IS NULL
                        ORDER BY joined_at DESC
                    `;
                let attendance = openAttendanceRows.find(
                    (row) => row.id && !activeAttendanceIds.has(row.id),
                );
                if (!attendance) {
                    [attendance] = await sql`
                        INSERT INTO meeting_participants (meeting_id, user_id, name, joined_at, left_at)
                        VALUES (${meeting.id}, ${socket.data.userId}, ${users[0].name || "Anonymous"}, NOW(), NULL)
                        RETURNING id
                    `;
                }

                currentUser = {
                    socketId: socket.id,
                    userId: socket.data.userId,
                    userName: users[0].name || "Anonymous",
                    imageUrl: users[0].image || "",
                    isHost: meeting.host_id === socket.data.userId,
                    audioEnabled: Boolean(audioEnabled),
                    videoEnabled: Boolean(videoEnabled),
                    handRaised: false,
                    screenSharing: false,
                    attendanceId: attendance.id,
                };

                currentRoomId = roomId;
                await socket.join(roomId);
                rooms.set(roomId, roomParticipants);
                roomParticipants.set(socket.id, currentUser);
                socket.emit("all-users", existingUsers);
                if (replacedSocketId) {
                    socket.to(roomId).emit("user-reconnected", { oldSocketId: replacedSocketId, user: currentUser });
                } else {
                    socket.to(roomId).emit("user-joined", currentUser);
                }
            } catch (error) {
                console.error("Error joining room in socket:", error);
                socket.emit("meeting-ended", { message: "Failed to join room." });
            }
        });

        socket.on("offer", ({ targetSocketId, sdp } = {}) => {
            if (!getRoomParticipant(socket, currentRoomId) || !rooms.get(currentRoomId)?.has(targetSocketId)) return;
            io.to(targetSocketId).emit("offer", {
                callerSocketId: socket.id,
                sdp,
                callerUser: currentUser,
            });
        });

        socket.on("answer", ({ targetSocketId, sdp } = {}) => {
            if (!getRoomParticipant(socket, currentRoomId) || !rooms.get(currentRoomId)?.has(targetSocketId)) return;
            io.to(targetSocketId).emit("answer", { responderSocketId: socket.id, sdp });
        });

        socket.on("ice-candidate", ({ targetSocketId, candidate } = {}) => {
            if (!getRoomParticipant(socket, currentRoomId) || !rooms.get(currentRoomId)?.has(targetSocketId)) return;
            io.to(targetSocketId).emit("ice-candidate", {
                senderSocketId: socket.id,
                candidate,
            });
        });

        socket.on("toggle-audio", ({ roomId, audioEnabled } = {}) => {
            const participant = getRoomParticipant(socket, roomId);
            if (!participant || typeof audioEnabled !== "boolean") return;
            participant.audioEnabled = audioEnabled;
            socket.to(roomId).emit("user-toggled-audio", { socketId: socket.id, audioEnabled });
        });

        socket.on("toggle-video", ({ roomId, videoEnabled } = {}) => {
            const participant = getRoomParticipant(socket, roomId);
            if (!participant || typeof videoEnabled !== "boolean") return;
            participant.videoEnabled = videoEnabled;
            socket.to(roomId).emit("user-toggled-video", {
                socketId: socket.id,
                videoEnabled: participant.screenSharing || videoEnabled,
            });
        });

        socket.on("toggle-hand-raise", ({ roomId, handRaised } = {}) => {
            const participant = getRoomParticipant(socket, roomId);
            if (!participant || typeof handRaised !== "boolean") return;
            participant.handRaised = handRaised;
            socket.to(roomId).emit("user-hand-raised", { socketId: socket.id, handRaised });
        });

        socket.on("toggle-screen-share", ({ roomId, screenSharing } = {}) => {
            const participant = getRoomParticipant(socket, roomId);
            if (!participant || typeof screenSharing !== "boolean") return;
            participant.screenSharing = screenSharing;
            socket.to(roomId).emit("user-screen-share", {
                socketId: socket.id,
                screenSharing,
                videoEnabled: screenSharing || participant.videoEnabled,
            });
        });

        socket.on("send-reaction", ({ roomId, reaction } = {}) => {
            const participant = getRoomParticipant(socket, roomId);
            if (!participant || !allowedReactions.has(reaction)) return;
            socket.to(roomId).emit("participant-reaction", { socketId: socket.id, reaction });
        });

        socket.on("send-message", async ({ roomId, message } = {}) => {
            const participant = getRoomParticipant(socket, roomId);
            if (!participant || typeof message?.text !== "string") return;
            const text = message.text.trim();
            if (!text || text.length > MAX_CHAT_MESSAGE_LENGTH) return;

            try {
                const meetings = await sql`
                    SELECT id FROM meetings
                    WHERE meeting_id = ${roomId} AND status != 'ended'
                `;
                if (!meetings.length) return;

                const [savedMessage] = await sql`
                    INSERT INTO meeting_messages (meeting_id, sender_id, sender_name, text, timestamp)
                    VALUES (${meetings[0].id}, ${participant.userId}, ${participant.userName}, ${text}, NOW())
                    RETURNING id, timestamp
                `;
                io.to(roomId).emit("receive-message", {
                    id: savedMessage.id,
                    text,
                    senderName: participant.userName,
                    senderId: participant.userId,
                    senderSocketId: socket.id,
                    timestamp: savedMessage.timestamp,
                    time: new Intl.DateTimeFormat("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                    }).format(new Date(savedMessage.timestamp)),
                });
            } catch (error) {
                console.error("Error saving chat message:", error);
            }
        });

        socket.on("leave-room", async ({ roomId } = {}, acknowledge) => {
            if (!getRoomParticipant(socket, roomId)) {
                acknowledge?.({ success: true });
                return;
            }
            await leaveRoom(roomId);
            acknowledge?.({ success: true });
        });

        socket.on("end-meeting", async ({ roomId } = {}, acknowledge) => {
            const participant = getRoomParticipant(socket, roomId);
            if (!participant?.isHost) {
                acknowledge?.({ success: false, error: "Only the host can end this meeting" });
                return;
            }

            try {
                const meetings = await sql`
                    UPDATE meetings SET status = 'ended', ended_at = NOW()
                    WHERE meeting_id = ${roomId} AND host_id = ${participant.userId} AND status != 'ended'
                    RETURNING id
                `;
                if (!meetings.length) {
                    acknowledge?.({ success: false, error: "Meeting not found or already ended" });
                    return;
                }

                rooms.delete(roomId);
                socket.to(roomId).emit("meeting-ended", { message: "The meeting has been ended by the host." });
                await sql`
                    UPDATE meeting_participants SET left_at = NOW()
                    WHERE meeting_id = ${meetings[0].id} AND left_at IS NULL
                `;
                acknowledge?.({ success: true });
            } catch (error) {
                console.error("Error ending meeting:", error);
                acknowledge?.({ success: false, error: "Could not end the meeting" });
            }
        });

        socket.on("disconnect", () => {
            if (!currentRoomId || !rooms.has(currentRoomId)) return;
            const disconnectedRoomId = currentRoomId;
            const timer = setTimeout(() => {
                pendingDisconnects.delete(socket.id);
                const roomParticipants = rooms.get(disconnectedRoomId);
                if (!roomParticipants?.has(socket.id)) return;
                leaveRoom(disconnectedRoomId);
            }, RECONNECT_GRACE_MS);
            pendingDisconnects.set(socket.id, timer);
        });
    });
}
