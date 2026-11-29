import { useState, useEffect, useRef, useCallback } from "react";
import { socket } from "../config/socket";
import toast from "react-hot-toast";

const ICE_SERVERS = {
    iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
        { urls: "stun:stun2.l.google.com:19302" },
    ],
};

const stopMediaStreamRef = (streamRef) => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
};

const clearTimerMapRef = (timerMapRef) => {
    timerMapRef.current.forEach((timer) => clearTimeout(timer));
    timerMapRef.current.clear();
};

const clearTimerRef = (timerRef) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
};

const closePeerConnectionsRef = (peersRef) => {
    peersRef.current.forEach((peer) => peer.close());
    peersRef.current.clear();
};

export const useWebRTC = (
    roomId,
    user,
    onMeetingEnded,
    enabled = true,
    initialStream = null,
    initialAudioEnabled = true,
    initialVideoEnabled = true,
) => {
    const [localStream, setLocalStream] = useState(null);
    const [remoteUsers, setRemoteUsers] = useState([]); // Array of { socketId, userId, userName, stream, audioEnabled, videoEnabled }
    const [audioEnabled, setAudioEnabled] = useState(initialAudioEnabled);
    const [videoEnabled, setVideoEnabled] = useState(initialVideoEnabled);

    const peersRef = useRef(new Map()); // socketId -> RTCPeerConnection
    const localStreamRef = useRef(null);
    const ownsLocalStreamRef = useRef(false);
    const screenStreamRef = useRef(null);
    const reactionTimersRef = useRef(new Map());
    const localReactionTimerRef = useRef(null);
    const [isScreenSharing, setIsScreenSharing] = useState(false);
    const [screenStream, setScreenStream] = useState(null);
    const [handRaised, setHandRaised] = useState(false);
    const [localReaction, setLocalReaction] = useState(null);

    // Initialize local media stream
    const initLocalStream = useCallback(async () => {
        const configureStream = (stream) => {
            stream.getAudioTracks().forEach((track) => {
                track.enabled = initialAudioEnabled;
            });
            stream.getVideoTracks().forEach((track) => {
                track.enabled = initialVideoEnabled;
            });
            return stream;
        };

        if (initialStream?.active) {
            const stream = configureStream(initialStream);
            localStreamRef.current = stream;
            ownsLocalStreamRef.current = false;
            setLocalStream(stream);
            return stream;
        }

        try {
            const stream = configureStream(await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: true,
            }));
            localStreamRef.current = stream;
            ownsLocalStreamRef.current = true;
            setLocalStream(stream);
            return stream;
        } catch (error) {
            toast.error("Could not access camera/microphone");
            console.error("Media devices access error:", error);
            // Fallback: try audio only
            try {
                const audioStream = configureStream(
                    await navigator.mediaDevices.getUserMedia({ audio: true }),
                );
                localStreamRef.current = audioStream;
                ownsLocalStreamRef.current = true;
                setLocalStream(audioStream);
                return audioStream;
            } catch (err) {
                console.error("Audio-only fallback error:", err);
                return null;
            }
        }
    }, [initialStream, initialAudioEnabled, initialVideoEnabled]);

    // Create RTCPeerConnection for a target socket
    const createPeerConnection = useCallback((targetSocketId, targetUser) => {
        if (peersRef.current.has(targetSocketId)) {
            return peersRef.current.get(targetSocketId);
        }

        const peer = new RTCPeerConnection(ICE_SERVERS);

        // Add local tracks to peer connection
        let hasVideoSender = false;
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach((track) => {
                if (track.kind !== "video" || !screenStreamRef.current) {
                    peer.addTrack(track, localStreamRef.current);
                    if (track.kind === "video") hasVideoSender = true;
                }
            });
        }
        if (screenStreamRef.current) {
            screenStreamRef.current.getVideoTracks().forEach((track) => {
                peer.addTrack(track, screenStreamRef.current);
                hasVideoSender = true;
            });
        }
        if (!hasVideoSender) {
            peer.addTransceiver("video", { direction: "sendrecv" });
        }

        // Handle ICE candidates
        peer.onicecandidate = (event) => {
            if (event.candidate) {
                socket.emit("ice-candidate", {
                    targetSocketId,
                    senderSocketId: socket.id,
                    candidate: event.candidate,
                });
            }
        };

        // Handle incoming remote stream tracks
        peer.ontrack = (event) => {
            const remoteStream = event.streams[0];
            setRemoteUsers((prev) => {
                const existingIndex = prev.findIndex((u) => u.socketId === targetSocketId);
                if (existingIndex > -1) {
                    const updated = [...prev];
                    updated[existingIndex] = {
                        ...updated[existingIndex],
                        stream: remoteStream,
                    };
                    return updated;
                } else {
                    return [
                        ...prev,
                        {
                            socketId: targetSocketId,
                            userId: targetUser?.userId,
                            userName: targetUser?.userName || "Participant",
                            imageUrl: targetUser?.imageUrl || "",
                            stream: remoteStream,
                            audioEnabled: targetUser?.audioEnabled ?? true,
                            videoEnabled: targetUser?.videoEnabled ?? true,
                            handRaised: targetUser?.handRaised ?? false,
                            screenSharing: targetUser?.screenSharing ?? false,
                        },
                    ];
                }
            });
        };

        peersRef.current.set(targetSocketId, peer);
        return peer;
    }, []);

    // Main WebRTC & Socket signaling setup effect
    useEffect(() => {
        if (!roomId || !user || !enabled) return;

        let isMounted = true;

        const startSession = async () => {
            const stream = await initLocalStream();

            if (!isMounted) {
                if (ownsLocalStreamRef.current && localStreamRef.current === stream) {
                    stopMediaStreamRef(localStreamRef);
                    ownsLocalStreamRef.current = false;
                }
                return;
            }

            const hasAudioTrack = Boolean(stream?.getAudioTracks().length);
            const hasVideoTrack = Boolean(stream?.getVideoTracks().length);
            const actualAudioEnabled = initialAudioEnabled && hasAudioTrack;
            const actualVideoEnabled = initialVideoEnabled && hasVideoTrack;
            setAudioEnabled(actualAudioEnabled);
            setVideoEnabled(actualVideoEnabled);

            if (!socket.connected) {
                socket.connect();
            }

            // Emit join room
            socket.emit("join-room", {
                roomId,
                user,
                audioEnabled: actualAudioEnabled,
                videoEnabled: actualVideoEnabled,
            });

            // 1. Receive all existing users in room
            socket.on("all-users", (existingUsers) => {
                existingUsers.forEach((existingUser) => {
                    const peer = createPeerConnection(existingUser.socketId, existingUser);

                    // Create offer to existing user
                    peer.createOffer()
                        .then((offer) => peer.setLocalDescription(offer))
                        .then(() => {
                            socket.emit("offer", {
                                targetSocketId: existingUser.socketId,
                                callerSocketId: socket.id,
                                sdp: peer.localDescription,
                            });
                        })
                        .catch((err) => console.error("Error creating offer:", err));
                });
            });

            // 2. Someone new joined -> add to state
            socket.on("user-joined", (newUser) => {
                toast(`${newUser.userName} joined the meeting`, { icon: "👋" });
                createPeerConnection(newUser.socketId, newUser);
            });

            // 3. Receive offer from caller
            socket.on("offer", async ({ callerSocketId, sdp, callerUser }) => {
                const peer = createPeerConnection(callerSocketId, callerUser);
                try {
                    await peer.setRemoteDescription(new RTCSessionDescription(sdp));
                    const answer = await peer.createAnswer();
                    await peer.setLocalDescription(answer);

                    socket.emit("answer", {
                        targetSocketId: callerSocketId,
                        responderSocketId: socket.id,
                        sdp: peer.localDescription,
                    });
                } catch (err) {
                    console.error("Error handling offer:", err);
                }
            });

            // 4. Receive answer from responder
            socket.on("answer", async ({ responderSocketId, sdp }) => {
                const peer = peersRef.current.get(responderSocketId);
                if (peer) {
                    try {
                        await peer.setRemoteDescription(new RTCSessionDescription(sdp));
                    } catch (err) {
                        console.error("Error setting remote description from answer:", err);
                    }
                }
            });

            // 5. Receive ICE candidate
            socket.on("ice-candidate", async ({ senderSocketId, candidate }) => {
                const peer = peersRef.current.get(senderSocketId);
                if (peer && candidate) {
                    try {
                        await peer.addIceCandidate(new RTCIceCandidate(candidate));
                    } catch (err) {
                        console.error("Error adding ICE candidate:", err);
                    }
                }
            });

            // 6. Handle peer audio toggle
            socket.on("user-toggled-audio", ({ socketId, audioEnabled }) => {
                setRemoteUsers((prev) => prev.map((u) => (u.socketId === socketId ? { ...u, audioEnabled } : u)));
            });

            // 7. Handle peer video toggle
            socket.on("user-toggled-video", ({ socketId, videoEnabled }) => {
                setRemoteUsers((prev) => prev.map((u) => (u.socketId === socketId ? { ...u, videoEnabled } : u)));
            });

            socket.on("user-hand-raised", ({ socketId, handRaised: remoteHandRaised }) => {
                setRemoteUsers((prev) => prev.map((u) => (
                    u.socketId === socketId ? { ...u, handRaised: remoteHandRaised } : u
                )));
            });

            socket.on("user-screen-share", ({ socketId, screenSharing, videoEnabled: remoteVideoEnabled }) => {
                setRemoteUsers((prev) => prev.map((u) => (
                    u.socketId === socketId
                        ? { ...u, screenSharing, videoEnabled: remoteVideoEnabled }
                        : u
                )));
            });

            socket.on("participant-reaction", ({ socketId, reaction }) => {
                setRemoteUsers((prev) => prev.map((u) => (
                    u.socketId === socketId ? { ...u, reaction } : u
                )));

                const previousTimer = reactionTimersRef.current.get(socketId);
                if (previousTimer) clearTimeout(previousTimer);
                const timer = setTimeout(() => {
                    setRemoteUsers((prev) => prev.map((u) => (
                        u.socketId === socketId ? { ...u, reaction: null } : u
                    )));
                    reactionTimersRef.current.delete(socketId);
                }, 3000);
                reactionTimersRef.current.set(socketId, timer);
            });

            // 8. Handle peer left
            socket.on("user-left", ({ socketId, user: leftUser }) => {
                if (leftUser) {
                    toast(`${leftUser.userName} left the meeting`);
                }
                const peer = peersRef.current.get(socketId);
                if (peer) {
                    peer.close();
                    peersRef.current.delete(socketId);
                }
                setRemoteUsers((prev) => prev.filter((u) => u.socketId !== socketId));
            });

            // 9. Handle meeting ended by host
            socket.on("meeting-ended", ({ message }) => {
                toast.error(message || "This meeting has ended");
                if (onMeetingEnded) {
                    onMeetingEnded(message);
                }
            });
        };

        startSession();

        // Cleanup on leave/unmount
        return () => {
            isMounted = false;

            // Stop local tracks
            if (ownsLocalStreamRef.current) {
                stopMediaStreamRef(localStreamRef);
            } else {
                localStreamRef.current = null;
            }
            ownsLocalStreamRef.current = false;
            stopMediaStreamRef(screenStreamRef);
            clearTimerMapRef(reactionTimersRef);
            clearTimerRef(localReactionTimerRef);

            // Close all peer connections
            closePeerConnectionsRef(peersRef);

            // Off socket listeners
            socket.off("all-users");
            socket.off("user-joined");
            socket.off("offer");
            socket.off("answer");
            socket.off("ice-candidate");
            socket.off("user-toggled-audio");
            socket.off("user-toggled-video");
            socket.off("user-hand-raised");
            socket.off("user-screen-share");
            socket.off("participant-reaction");
            socket.off("user-left");
            socket.off("meeting-ended");

            socket.disconnect();
        };
    }, [
        roomId,
        user,
        enabled,
        initialAudioEnabled,
        initialVideoEnabled,
        createPeerConnection,
        initLocalStream,
        onMeetingEnded,
    ]);

    // Toggle local mic
    const toggleAudio = () => {
        const audioTracks = localStreamRef.current?.getAudioTracks() || [];
        if (!audioEnabled && audioTracks.length === 0) {
            toast.error("No microphone is available. Check your microphone permission.");
            return;
        }
        const newState = !audioEnabled;
        audioTracks.forEach((track) => {
            track.enabled = newState;
        });
        setAudioEnabled(newState);
        socket.emit("toggle-audio", { roomId, audioEnabled: newState });
    };

    // Toggle local camera
    const toggleVideo = () => {
        const videoTracks = localStreamRef.current?.getVideoTracks() || [];
        if (videoEnabled && videoTracks.length === 0) {
            toast.error("No camera is available. Check your camera permission.");
            return;
        }
        const newState = !videoEnabled;
        videoTracks.forEach((track) => {
            track.enabled = newState;
        });
        setVideoEnabled(newState);
        socket.emit("toggle-video", { roomId, videoEnabled: newState });
    };

    const stopScreenShare = useCallback(async () => {
        const screenStream = screenStreamRef.current;
        if (!screenStream) return;

        screenStreamRef.current = null;
        const cameraTrack = localStreamRef.current?.getVideoTracks()[0] || null;
        const replacements = [...peersRef.current.values()].map((peer) => {
            const sender = peer.getTransceivers()
                .find((transceiver) => transceiver.receiver.track.kind === "video")?.sender;
            return sender ? sender.replaceTrack(cameraTrack) : Promise.resolve();
        });
        const results = await Promise.allSettled(replacements);
        results.forEach((result) => {
            if (result.status === "rejected") {
                console.error("Could not restore camera track after screen sharing:", result.reason);
            }
        });

        screenStream.getTracks().forEach((track) => track.stop());
        setIsScreenSharing(false);
        setScreenStream(null);
        socket.emit("toggle-screen-share", { roomId, screenSharing: false });
    }, [roomId]);

    const startScreenShare = useCallback(async () => {
        if (!navigator.mediaDevices?.getDisplayMedia) {
            throw new Error("Screen sharing is not supported by this browser");
        }

        const screenStream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: false,
        });
        const screenTrack = screenStream.getVideoTracks()[0];
        if (!screenTrack) {
            screenStream.getTracks().forEach((track) => track.stop());
            throw new Error("No screen video track was captured");
        }

        const cameraTrack = localStreamRef.current?.getVideoTracks()[0] || null;
        const senders = [...peersRef.current.values()]
            .map((peer) => peer.getTransceivers()
                .find((transceiver) => transceiver.receiver.track.kind === "video")?.sender)
            .filter(Boolean);

        screenStreamRef.current = screenStream;
        try {
            await Promise.all(senders.map((sender) => sender.replaceTrack(screenTrack)));
        } catch (error) {
            screenStreamRef.current = null;
            await Promise.allSettled(senders.map((sender) => sender.replaceTrack(cameraTrack)));
            screenStream.getTracks().forEach((track) => track.stop());
            throw error;
        }

        screenTrack.onended = () => {
            stopScreenShare();
        };
        setScreenStream(screenStream);
        setIsScreenSharing(true);
        socket.emit("toggle-screen-share", { roomId, screenSharing: true });
    }, [roomId, stopScreenShare]);

    const toggleScreenShare = useCallback(() => (
        isScreenSharing ? stopScreenShare() : startScreenShare()
    ), [isScreenSharing, startScreenShare, stopScreenShare]);

    const toggleHandRaise = useCallback(() => {
        setHandRaised((previous) => {
            const next = !previous;
            socket.emit("toggle-hand-raise", { roomId, handRaised: next });
            return next;
        });
    }, [roomId]);

    const sendReaction = useCallback((reaction) => {
        setLocalReaction(reaction);
        if (localReactionTimerRef.current) clearTimeout(localReactionTimerRef.current);
        localReactionTimerRef.current = setTimeout(() => setLocalReaction(null), 3000);
        socket.emit("send-reaction", { roomId, reaction });
    }, [roomId]);

    // End meeting for everyone (Host action)
    const endMeeting = useCallback(() => {
        if (!roomId) {
            return Promise.reject(new Error("Meeting ID is missing"));
        }

        return new Promise((resolve, reject) => {
            socket.timeout(15000).emit("end-meeting", { roomId }, (timeoutError, response) => {
                if (timeoutError) {
                    reject(new Error("Timed out while ending the meeting"));
                } else if (!response?.success) {
                    reject(new Error(response?.error || "Could not end the meeting"));
                } else {
                    resolve();
                }
            });
        });
    }, [roomId]);

    return {
        localStream,
        remoteUsers,
        audioEnabled,
        videoEnabled,
        toggleAudio,
        toggleVideo,
        isScreenSharing,
        screenStream,
        toggleScreenShare,
        handRaised,
        toggleHandRaise,
        localReaction,
        sendReaction,
        endMeeting,
    };
};
