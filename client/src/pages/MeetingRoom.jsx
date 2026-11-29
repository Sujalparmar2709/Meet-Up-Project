import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { dummyMeetingDetails } from '../assets/asset';
import { VideoGrid } from '../components/meeting/VideoGrid';
import { useWebRTC } from '../hooks/useWebRTC';
import ChatPanel from '../components/meeting/ChatPanel';
import { useChat } from '../hooks/useChat';
import ParticipantList from '../components/meeting/ParticipantList';
import ControlBar from '../components/meeting/ControlBar';
import Loader from '../components/Loader';
import toast from 'react-hot-toast';
import { useAuth, useUser } from '@clerk/react';
import api from '../config/api.js';
import MeetingLobby from '../components/meeting/MeetingLobby';

const Meetingroom = () => {
  const {meetingId} = useParams()
  const navigate = useNavigate()
  const roomRef = useRef(null)
  const {user} = useUser();
  const { isLoaded, isSignedIn, getToken } = useAuth();

  const[isParticipantsOpen, setIsParticipantsOpen] = useState(false)
  const [loadingMeeting, setLoadingMeeting] = useState(true);
  const [meetingHostId, setMeetingHostId] = useState(null);
  const [meetingTitle, setMeetingTitle] = useState("");
  const [previewStream, setPreviewStream] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(true);
  const previewStreamRef = useRef(null);
  const [prejoinAudioEnabled, setPrejoinAudioEnabled] = useState(true);
  const [prejoinVideoEnabled, setPrejoinVideoEnabled] = useState(true);
  const [previewDeviceLoading, setPreviewDeviceLoading] = useState(false);
  const [hasJoined, setHasJoined] = useState(false);
  const [layout, setLayout] = useState("grid");
  const [isFullscreen, setIsFullscreen] = useState(false);

  const userdata =  useMemo(()=>{
    if(!user) return null;
    return {
      id: user.id,
      name: user.fullName || user.firstName || user.primaryEmailAddress?.emailAddress?.split
      ("@")[0] || "User",
      emai:user.primaryEmailAddress?.emailAddress || "",
      image:user.imageUrl || "",
    }
  },[user])

  const handleMeetingEnded = useCallback(() =>{
    navigate('/dashboard')
  }, [navigate])

  const userId = userdata?.id;
  useEffect(() => {
    if (loadingMeeting || !userId) return;

    let active = true;
    const startPreview = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        previewStreamRef.current = stream;
        setPreviewStream(stream);
        setPrejoinAudioEnabled(stream.getAudioTracks().length > 0);
        setPrejoinVideoEnabled(stream.getVideoTracks().length > 0);
      } catch (error) {
        console.error("Could not start camera and microphone preview:", error);
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          if (!active) {
            stream.getTracks().forEach((track) => track.stop());
            return;
          }
          previewStreamRef.current = stream;
          setPreviewStream(stream);
          setPrejoinAudioEnabled(stream.getAudioTracks().length > 0);
          setPrejoinVideoEnabled(false);
          toast("Camera unavailable; you can still join with audio.", { icon: "🎙️" });
        } catch (audioError) {
          console.error("Could not start microphone preview:", audioError);
          setPrejoinAudioEnabled(false);
          setPrejoinVideoEnabled(false);
        }
      } finally {
        if (active) setPreviewLoading(false);
      }
    };

    startPreview();
    return () => {
      active = false;
      previewStreamRef.current?.getTracks().forEach((track) => track.stop());
      previewStreamRef.current = null;
    };
  }, [loadingMeeting, userId]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;

    let isMounted = true;

    const validateMeeting = async () => {
      try {
        const token = await getToken();
        const { data } = await api.post(`/api/meetings/${meetingId}`, {}, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setMeetingHostId(data.meeting.host.id);
        setMeetingTitle(data.meeting.title);
      } catch (error) {
        toast.error(error.response?.data?.error || "Could not join this meeting");
        navigate('/dashboard', { replace: true });
      } finally {
        if (isMounted) setLoadingMeeting(false);
      }
    };

    validateMeeting();
    return () => {
      isMounted = false;
    };
  }, [getToken, isLoaded, isSignedIn, meetingId, navigate]);

  const{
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
  } = useWebRTC(
    meetingId,
    userdata,
    handleMeetingEnded,
    !loadingMeeting && hasJoined,
    previewStream,
    prejoinAudioEnabled,
    prejoinVideoEnabled)

  const {messages, setMessage, unreadCount, isChatOpen, toggleChat} = useChat(meetingId, userdata)
  const isHost = Boolean(
    userdata?.id && meetingHostId && String(userdata.id) === String(meetingHostId)
  );

  useEffect(() => {
    const updateFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", updateFullscreen);
    return () => document.removeEventListener("fullscreenchange", updateFullscreen);
  }, []);

  const handleLeave = () =>{
    toast("You left the meeting");
    navigate("/dashboard")
  }

  const handleToggleChat = () => {
    if (isParticipantsOpen) setIsParticipantsOpen(false);
    toggleChat();
  };

  const handleToggleParticipants = () => {
    if (isChatOpen) toggleChat();
    setIsParticipantsOpen((previous) => !previous);
  };

  const handleEndMeeting = async () =>{
    try {
      await endMeeting();
      toast.success("Meeting ended for all participants");
      navigate("/dashboard");
    } catch (error) {
      toast.error(error.message || "Could not end the meeting");
    }
  }

  const handleToggleScreenShare = async () => {
    try {
      await toggleScreenShare();
    } catch (error) {
      if (error.name !== "AbortError") {
        toast.error(error.message || "Could not share your screen");
      }
    }
  };

  const handleToggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await roomRef.current?.requestFullscreen();
      }
    } catch (error) {
      console.error("Could not toggle fullscreen:", error);
      toast.error("Fullscreen is unavailable in this browser");
    }
  };

  const togglePreviewDevice = async (device) => {
    const isAudio = device === "audio";
    const isEnabled = isAudio ? prejoinAudioEnabled : prejoinVideoEnabled;
    const tracks = isAudio
      ? previewStreamRef.current?.getAudioTracks() || []
      : previewStreamRef.current?.getVideoTracks() || [];
    const liveTrack = tracks.find((track) => track.readyState === "live");
    const setEnabled = isAudio ? setPrejoinAudioEnabled : setPrejoinVideoEnabled;

    if (isEnabled) {
      tracks.forEach((track) => {
        track.enabled = false;
      });
      setEnabled(false);
      return;
    }

    if (liveTrack) {
      liveTrack.enabled = true;
      setEnabled(true);
      return;
    }

    setPreviewDeviceLoading(true);
    try {
      const newStream = await navigator.mediaDevices.getUserMedia(
        isAudio ? { audio: true } : { video: true, audio: false },
      );
      const newTrack = isAudio
        ? newStream.getAudioTracks()[0]
        : newStream.getVideoTracks()[0];

      if (!newTrack) {
        newStream.getTracks().forEach((track) => track.stop());
        throw new Error(`No ${isAudio ? "microphone" : "camera"} track was returned`);
      }

      const retainedTracks = (previewStreamRef.current?.getTracks() || [])
        .filter((track) => track.readyState === "live" && track.kind !== newTrack.kind);
      const mergedStream = new MediaStream([...retainedTracks, ...newStream.getTracks()]);
      previewStreamRef.current = mergedStream;
      setPreviewStream(mergedStream);
      setEnabled(true);
    } catch (error) {
      console.error(`Could not enable preview ${device}:`, error);
      toast.error(`Could not access your ${isAudio ? "microphone" : "camera"}`);
    } finally {
      setPreviewDeviceLoading(false);
    }
  };

  if(loadingMeeting || !userdata){
    return <Loader text="Joining Meeting Room..."/>
  }

  if (!hasJoined) {
    return (
      <MeetingLobby
        meetingId={meetingId}
        user={userdata}
        stream={previewStream}
        previewLoading={previewLoading}
        audioEnabled={prejoinAudioEnabled}
        videoEnabled={prejoinVideoEnabled}
        onToggleAudio={() => togglePreviewDevice("audio")}
        onToggleVideo={() => togglePreviewDevice("video")}
        devicesLoading={previewDeviceLoading}
        onJoin={() => setHasJoined(true)}
      />
    );
  }

  return (
    <div ref={roomRef} className='h-screen w-full bg-slate-100 text-slate-900 flex flex-col
    overflow-hidden relative font-sans'>

      <header className='w-full bg-white/90 backdrop-blur-md px-6 py-3 border-b 
      border-slate-200 flex items-center justify-between z-30 shadow-xs'>
        <div className='flex items-center gap-3'>
          <h2 className='text-base font-semibold text-slate-900 tracking-tight'>
            {meetingTitle || dummyMeetingDetails.title} ({ meetingId || dummyMeetingDetails.meetingId })
          </h2>
          <span className='size-1.5 rounded-full bg-emerald-500 animate-pulse'/>
        </div>
      </header>
      <div className='relative flex flex-1 overflow-hidden'>
        <VideoGrid
        localStream={localStream}
        screenStream={screenStream}
        localUser={userdata}
        remoteUsers={remoteUsers}
        audioEnabled={audioEnabled}
        videoEnabled={videoEnabled}
        isScreenSharing={isScreenSharing}
        handRaised={handRaised}
        localReaction={localReaction}
        layout={layout} />

        <ChatPanel 
        isOpen={isChatOpen}
        onClose={toggleChat}
        messages={messages}
        onSendMessage={setMessage}
        currentUser={userdata}/>

        <ParticipantList
        isOpen={isParticipantsOpen}
        onClose={() => setIsParticipantsOpen(false)}
        localUser={userdata}
        localAudio={audioEnabled}
        localVideo={videoEnabled}
        remoteUsers={remoteUsers}
        meetingHostId={meetingHostId}
        localHandRaised={handRaised}
        localScreenSharing={isScreenSharing}
        />
      </div>
        <ControlBar
        roomId={meetingId || dummyMeetingDetails.meetingId}
        audioEnabled={audioEnabled}
        videoEnabled={videoEnabled}
        onToggleAudio={toggleAudio}
        onToggleVideo={toggleVideo}
        onToggleScreenShare={handleToggleScreenShare}
        isScreenSharing={isScreenSharing}
        onToggleHandRaise={toggleHandRaise}
        handRaised={handRaised}
        onReaction={sendReaction}
        layout={layout}
        onToggleLayout={() => setLayout((current) => current === "grid" ? "spotlight" : "grid")}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onToggleChat={handleToggleChat}
        onToggleParticipants={handleToggleParticipants}
        isChatOpen={isChatOpen}
        isParticipantsOpen={isParticipantsOpen}
        unreadCount={unreadCount}
        participantCount={1 + remoteUsers.length}
        isHost={isHost}
        onLeave={handleLeave}
        onEndMeeting={handleEndMeeting}
        />
    </div>
  )
}

export default Meetingroom