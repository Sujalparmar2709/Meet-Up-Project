import { sql } from "./config/db.js";

//Socket .IO Room State: RoomId -> Map<SocketId, ParticipantObject>

const rooms = new Map();
const allowedReactions = new Set(["👍", "❤️", "😂", "👏"]);

export function setupSocketIO(io){
    io.on("connection", (socket)=>{
        let currentRoomId = null;
        let currentUser = null;

        socket.on("join-room", async ({ roomId, user, audioEnabled = true, videoEnabled = true }) => {
            try {
                const meetings = await sql`
                    SELECT * FROM meetings WHERE meeting_id = ${roomId}
                `;
                if (meetings.length === 0) {
                    socket.emit("meeting-ended", { message: "Meeting not found." });
                    return;
                }

                const meeting = meetings[0];
                if (meeting.status === "ended") {
                    socket.emit("meeting-ended", { message: "This meeting has ended." });
                    return;
                }

                const hosts = await sql`SELECT plan FROM users WHERE id = ${meeting.host_id}`;
                const hostPlan = (hosts[0]?.plan || "free").toLowerCase();
                const maxParticipants = hostPlan === "premium" ? 100 : 10;
                const roomParticipants = rooms.get(roomId) || new Map();

                if (roomParticipants.size >= maxParticipants) {
                    socket.emit("meeting-ended", {
                        message: `Meeting capacity limit reached (max ${maxParticipants} participants for ${hostPlan} plan).`,
                    });
                    return;
                }

                currentUser = {
                    socketId: socket.id,
                    userId: user?.id,
                    userName: user?.name || "Anonymous",
                    imageUrl: user?.image || "",
                    isHost: meeting.host_id?.toString() === user?.id?.toString(),
                    audioEnabled,
                    videoEnabled,
                    handRaised: false,
                    screenSharing: false,
                };
                const existingUsers = Array.from(roomParticipants.values());
                const userId = user?.id || null;
                const existingParticipants = userId
                    ? await sql`
                        SELECT id FROM meeting_participants
                        WHERE meeting_id = ${meeting.id} AND user_id = ${userId}
                    `
                    : await sql`
                        SELECT id FROM meeting_participants
                        WHERE meeting_id = ${meeting.id}
                        AND user_id IS NULL AND name = ${currentUser.userName}
                    `;

                if (existingParticipants.length === 0) {
                    await sql`
                        INSERT INTO meeting_participants (meeting_id, user_id, name, joined_at)
                        VALUES (${meeting.id}, ${userId}, ${currentUser.userName}, NOW())
                    `;
                }

                currentRoomId = roomId;
                socket.join(roomId);
                rooms.set(roomId, roomParticipants);
                roomParticipants.set(socket.id, currentUser);
                socket.emit("all-users", existingUsers);
                socket.to(roomId).emit("user-joined", currentUser);
            } catch (error) {
                console.error("Error joining room in socket:", error);
                socket.emit("meeting-ended", { message: "Failed to join room." });
            }
                socket.on('offer', ({ targetSocketId, callerSocketId, sdp}) =>{
                    io.to(targetSocketId).emit("offer", {
                        callerSocketId,
                        sdp,
                        callerUser:currentUser,
                    })
                })

                socket.on('answer', ({ targetSocketId, responderSocketId, sdp}) =>{
                    io.to(targetSocketId).emit("answer", {
                        responderSocketId,
                        sdp,
                    })
                })

                socket.on('ice-candidate', ({ targetSocketId, senderSocketId, candidate }) => {
                    io.to(targetSocketId).emit("ice-candidate", {
                        senderSocketId,
                        candidate,
                    })
                })

                // Audio toggle event
                socket.on('toggle-audio', ({ roomId, audioEnabled }) => {
                    if (rooms.has(roomId) && rooms.get(roomId).has(socket.id)) {
                        rooms.get(roomId).get(socket.id).audioEnabled = audioEnabled;
                    }

                    socket.to(roomId).emit('user-toggled-audio', {
                        socketId: socket.id,
                        audioEnabled,
                    })
                })

                // Video toggle event
                socket.on('toggle-video', ({ roomId, videoEnabled }) => {
                    const participant = rooms.get(roomId)?.get(socket.id);
                    if (participant) participant.videoEnabled = videoEnabled;

                    socket.to(roomId).emit('user-toggled-video', {
                        socketId: socket.id,
                        videoEnabled: participant?.screenSharing || videoEnabled,
                    });
                });

                socket.on("toggle-hand-raise", ({ roomId, handRaised }) => {
                    const participant = rooms.get(roomId)?.get(socket.id);
                    if (!participant) return;

                    participant.handRaised = Boolean(handRaised);
                    socket.to(roomId).emit("user-hand-raised", {
                        socketId: socket.id,
                        handRaised: participant.handRaised,
                    });
                });

                socket.on("toggle-screen-share", ({ roomId, screenSharing }) => {
                    const participant = rooms.get(roomId)?.get(socket.id);
                    if (!participant) return;

                    participant.screenSharing = Boolean(screenSharing);
                    socket.to(roomId).emit("user-screen-share", {
                        socketId: socket.id,
                        screenSharing: participant.screenSharing,
                        videoEnabled: participant.screenSharing || participant.videoEnabled,
                    });
                });

                socket.on("send-reaction", ({ roomId, reaction }) => {
                    if (!rooms.get(roomId)?.has(socket.id) || !allowedReactions.has(reaction)) return;

                    socket.to(roomId).emit("participant-reaction", {
                        socketId: socket.id,
                        reaction,
                    });
                });


            socket.on("send-message", async ({ roomId, message }) => {
            try {
                const meetings = await sql`
                SELECT id, status FROM meetings
                WHERE meeting_id = ${roomId}
                `;

                if (meetings.length > 0 && meetings[0].status !== "ended") {
                const meetingId = meetings[0].id;
                const senderId = message.senderId || null;

                await sql`
                    INSERT INTO meeting_messages
                    (meeting_id, sender_id, sender_name, text, timestamp)
                    VALUES (
                    ${meetingId},
                    ${senderId},
                    ${message.senderName || "Anonymous"},
                    ${message.text},
                    NOW()
                    )`;
                    io.in(roomId).emit("receive-message", {
                        ...message,
                        senderSocketId: socket.id,
                    })
                }
            } catch (error) {
                console.error("Error saving chat message to DB:", error);
            }
        });

            socket.on('end-meeting', async ({ roomId }, acknowledge) => {
                try {
                    if (!currentUser?.isHost) {
                        acknowledge?.({ success: false, error: "Only the host can end this meeting" });
                        return;
                    }

                    const meetings = await sql`
                        UPDATE meetings
                        SET status = 'ended', ended_at = NOW()
                        WHERE meeting_id = ${roomId} AND status != 'ended'
                        RETURNING id
                    `;

                    if (meetings.length === 0) {
                        acknowledge?.({ success: false, error: "Meeting not found or already ended" });
                        return;
                    }

                    rooms.delete(roomId);
                    socket.to(roomId).emit("meeting-ended", {
                        message: "The meeting has been ended by the host."
                    });
                    acknowledge?.({ success: true });

                    try {
                        await sql`
                            UPDATE meeting_participants
                            SET left_at = NOW()
                            WHERE meeting_id = ${meetings[0].id} AND left_at IS NULL
                        `;
                    } catch (error) {
                        console.error("Error marking meeting participants as left:", error);
                    }
                } catch (error) {
                    console.error("Error ending meeting:", error);
                    acknowledge?.({ success: false, error: "Could not end the meeting" });
                }
            });  
            
            socket.on('disconnect', () => {
                if (currentRoomId && rooms.has(currentRoomId)) {
                    const roomParticipants = rooms.get(currentRoomId);
                    roomParticipants.delete(socket.id);

                    if (roomParticipants.size === 0) {
                        rooms.delete(currentRoomId);
                    } else {
                        // Notify remaining peers that a user disconnected
                        socket.to(currentRoomId).emit("user-left", {
                            socketId: socket.id,
                            user: currentUser,
                        });
                    }
                }
            });
        })
    })
}