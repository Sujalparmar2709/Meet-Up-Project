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
import { PhoneOffIcon } from 'lucide-react';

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
  const [previewWarning, setPreviewWarning] = useState("");
  const previewStreamRef = useRef(null);
  const [prejoinAudioEnabled, setPrejoinAudioEnabled] = useState(true);
  const [prejoinVideoEnabled, setPrejoinVideoEnabled] = useState(true);
  const [previewDeviceLoading, setPreviewDeviceLoading] = useState(false);
  const [hasJoined, setHasJoined] = useState(false);
  const [layout, setLayout] = useState("grid");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [isEndingMeeting, setIsEndingMeeting] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);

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
        setPreviewWarning("");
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
          setPreviewWarning("Camera access is unavailable. You can join with your microphone, or enable the camera after checking browser permissions.");
          setPrejoinAudioEnabled(stream.getAudioTracks().length > 0);
          setPrejoinVideoEnabled(false);
          toast("Camera unavailable; you can still join with audio.", { icon: "🎙️" });
        } catch (audioError) {
          console.error("Could not start microphone preview:", audioError);
          setPreviewWarning("Camera and microphone are unavailable. Check browser permissions and make sure no other app is using them.");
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
    prejoinVideoEnabled,
    getToken)

  const {messages, setMessage, unreadCount, isChatOpen, toggleChat} = useChat(meetingId, userdata)
  const isHost = Boolean(
    userdata?.id && meetingHostId && String(userdata.id) === String(meetingHostId)
  );

  useEffect(() => {
    const updateFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", updateFullscreen);
    return () => document.removeEventListener("fullscreenchange", updateFullscreen);
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      toast.success("Internet connection restored");
    };
    const handleOffline = () => {
      setIsOnline(false);
      toast.error("You are offline. Reconnecting to the meeting…", { duration: 6000 });
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const handleLeave = () =>{
    toast("You left the meeting");
    navigate("/dashboard")
  }

  const handleToggleChat = useCallback(() => {
    if (isParticipantsOpen) setIsParticipantsOpen(false);
    toggleChat();
  }, [isParticipantsOpen, toggleChat]);

  const handleToggleParticipants = useCallback(() => {
    if (isChatOpen) toggleChat();
    setIsParticipantsOpen((previous) => !previous);
  }, [isChatOpen, toggleChat]);

  const handleEndMeeting = async () =>{
    if (isEndingMeeting) return;
    setIsEndingMeeting(true);
    try {
      await endMeeting();
      toast.success("Meeting ended for all participants");
      navigate("/dashboard");
    } catch (error) {
      toast.error(error.message || "Could not end the meeting");
    } finally {
      setIsEndingMeeting(false);
      setShowEndConfirm(false);
    }
  }

  const handleToggleScreenShare = useCallback(async () => {
    try {
      await toggleScreenShare();
    } catch (error) {
      if (error.name !== "AbortError") {
        toast.error(error.message || "Could not share your screen");
      }
    }
  }, [toggleScreenShare]);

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

  useEffect(() => {
    if (!hasJoined) return undefined;
    const startedAt = Date.now();
    const timer = window.setInterval(() => setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [hasJoined]);

  useEffect(() => {
    if (!hasJoined) return undefined;
    const handleShortcut = (event) => {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      const key = event.key.toLowerCase();
      if (key === "m") toggleAudio();
      else if (key === "v") toggleVideo();
      else if (key === "c") handleToggleChat();
      else if (key === "p") handleToggleParticipants();
      else if (key === "s") handleToggleScreenShare();
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [hasJoined, toggleAudio, toggleVideo, handleToggleChat, handleToggleParticipants, handleToggleScreenShare]);

  const formattedDuration = `${String(Math.floor(elapsedSeconds / 60)).padStart(2, "0")}:${String(elapsedSeconds % 60).padStart(2, "0")}`;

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
        warning={previewWarning}
        onJoin={() => setHasJoined(true)}
      />
    );
  }

  return (
    <div ref={roomRef} className='relative flex h-[100dvh] min-h-0 w-full flex-col overflow-hidden bg-[#090e1a] font-sans text-white'>

      <header className='z-30 flex w-full items-center justify-between border-b border-white/[0.08] bg-[#10172a]/95 px-4 py-3 shadow-lg shadow-black/10 backdrop-blur-xl sm:px-6'>
        <div className='flex min-w-0 items-center gap-3'>
          <div className='grid size-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary'><img src='/logo.svg' alt='' className='size-5' /></div>
          <div className='min-w-0'>
          <h2 className='truncate text-sm font-semibold tracking-tight text-white sm:text-base'>
            {meetingTitle || dummyMeetingDetails.title} ({ meetingId || dummyMeetingDetails.meetingId })
          </h2>
          <p className='mt-0.5 hidden text-[11px] text-slate-400 sm:block'>MeetUp video room</p>
          </div>
        </div>
        <div className='flex shrink-0 items-center gap-3 sm:gap-5'>
          <span className='hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 font-mono text-xs text-slate-300 sm:inline-flex'><span className='size-1.5 rounded-full bg-emerald-400 animate-soft-pulse' />{formattedDuration}</span>
          <span className='hidden text-[10px] font-medium text-slate-500 xl:inline'>M mic / V camera / C chat</span>
        </div>
      </header>
      {!isOnline && <div role="alert" className="z-40 flex items-center justify-center gap-2 bg-amber-400 px-4 py-2 text-center text-xs font-semibold text-slate-950 sm:text-sm"><span aria-hidden="true">⚠</span> Internet connection lost. Your meeting will reconnect automatically when you’re back online.</div>}
      <div className='relative flex min-h-0 flex-1 overflow-hidden'>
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
        onLeave={() => setShowLeaveConfirm(true)}
        onEndMeeting={() => setShowEndConfirm(true)}
        />
        {showLeaveConfirm && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/70 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowLeaveConfirm(false); }}>
          <section className="animate-fade-up w-full max-w-md rounded-3xl border border-white/10 bg-[#111a2d] p-6 text-white shadow-2xl" role="alertdialog" aria-modal="true" aria-labelledby="leave-meeting-title">
            <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-amber-400/15 text-amber-300"><PhoneOffIcon className="size-5" /></div>
            <h2 id="leave-meeting-title" className="text-xl font-semibold">Leave this meeting?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">You’ll be disconnected from the room. You can rejoin with the meeting code.</p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setShowLeaveConfirm(false)} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/5">Stay</button>
              <button type="button" onClick={handleLeave} className="rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-400">Leave meeting</button>
            </div>
          </section>
        </div>}
        {showEndConfirm && <div className="fixed inset-0 z-[100] grid place-items-center bg-slate-950/70 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !isEndingMeeting) setShowEndConfirm(false); }}>
          <section className="animate-fade-up w-full max-w-md rounded-3xl border border-white/10 bg-[#111a2d] p-6 text-white shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="end-meeting-title">
            <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-rose-500/15 text-rose-300"><PhoneOffIcon className="size-5" /></div>
            <h2 id="end-meeting-title" className="text-xl font-semibold">End this meeting for everyone?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">All participants will be disconnected, and this room will be marked as ended.</p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" disabled={isEndingMeeting} onClick={() => setShowEndConfirm(false)} className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/5 disabled:opacity-50">Cancel</button>
              <button type="button" disabled={isEndingMeeting} onClick={handleEndMeeting} className="rounded-xl bg-rose-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-400 disabled:opacity-50">{isEndingMeeting ? "Ending…" : "End meeting"}</button>
            </div>
          </section>
        </div>}
    </div>
  )
}

export default Meetingroom
