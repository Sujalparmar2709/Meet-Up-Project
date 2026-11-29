import { sql } from "./config/db.js";

//Socket .IO Room State: RoomId -> Map<SocketId, ParticipantObject>

const rooms = new Map();

export function setupSocketIO(io){
    io.on("connection", (socket)=>{
        let currentRoomId = null;
        let currentUser = null;

        socket.on("join-room", async ({roomId, user, audioEnabled = true, VideoEnabled =true }) =>{
                try {
                    const meetings = await sql`SELECT * FROM meeting WHERE meeting_id = $
                    {roomId}`;
                    if(meeting.length === 0){
                        socket.emit("meeting-ended", {message: "Meeting not found."})
                        return;
                    }
                    const meeting = meeting[0]; 
                    if(meeting.status === 0){
                        socket.emit("meeting-ended", {message: "This Meeting already ended. "})
                        return;
                    }
                    currentRoomId = roomId;
                    const isHost = meeting.host_id && user?.id && meeting.host_id.toString() === user.id.toString();

                    currentUser = {
                        socketId: socket.id,
                        userId: user?.id,
                        userName: user?.name || "Anonymous", 
                        isHost,
                        audioEnabled,
                        VideoEnabled,
                    }
                    if(!rooms.has(roomId)){
                        rooms.set(roomId, new Map())
                    }
                    const roomParticipants = rooms.get(roomId);

                    const hosts = await sql`SELECT plan FROM users WHERE id = ${meeting.host_id}`;

                    const hostPlan = hosts[0]?.plan || "free";
                    const maxParticipants = hostPlan === "Premium" ? 100 : 10;
                    
                    if(roomParticipants.size >= maxParticipants){
                        socket.emit("meeting-ended", {
                            message:`Meeting capacity limit reached (max ${maxParticipants}
                            participants for ${hostPlan.toUpperCase()} plan). Host must upgrade to
                            premium for up to 100 participants!`,
                        })
                        return 
                    }
                    socket.join(roomId)

                    const existingUser = Array.from(roomParticipants.values());

                    roomParticipants.set(socket.id, currentUser);

                    // Save participant into DB if not already present
                    const userId = user?.id || null;

                    const existingParticipants = await sql`
                        SELECT id FROM meeting_participants
                        WHERE meeting_id = ${meeting.id}
                        AND ((${userId}::text IS NOT NULL AND user_id = ${userId}) OR name = ${currentUser.userName})`;

                    if (existingParticipants.length === 0) {
                        await sql`
                            INSERT INTO meeting_participants (meeting_id, user_id, name, joined_at)
                            VALUES (${meeting.id}, ${userId}, ${currentUser.userName}, NOW())
                        `;
                    }
                    // Send list of existing users to the newcomer
                    socket.emit("all-users", existingUsers);

                    // Notify everyone else in the room
                    socket.to(roomId).emit("user-joined", currentUser);
                } catch (err) {
                    console.error("Error joining room in socket:", err);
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
                    if (rooms.has(roomId) && rooms.get(roomId).has(socket.id)) {
                        rooms.get(roomId).get(socket.id).videoEnabled = videoEnabled;
                    }

                    socket.to(roomId).emit('user-toggled-audio', {
                        socketId: socket.id,
                        videoEnabled,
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
                    io.in(roomId).emit("recieve-message", {
                        ...message,
                        senderSocketId: socket.id,
                    })
                }
            } catch (error) {
                console.log("Error saving chat message to DB :", err);
            }
        });

            socket.on('end-meeting', async ({ roomId }) => {
                try {
                    await sql`
                        UPDATE meetings
                        SET status = 'ended', ended_at = NOW()
                        WHERE meeting_id = ${roomId}`;

                    io.on(roomId).emit("meeting-ended", {
                        message: "The meeting has been ended by the host."
                    });

                    rooms.delete(roomId);
                } catch (err) {
                    console.error("Error ending meeting:", err);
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