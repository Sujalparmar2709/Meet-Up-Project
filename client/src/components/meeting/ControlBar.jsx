import {
    CheckIcon,
    CopyIcon,
    HandIcon,
    LayoutGridIcon,
    MaximizeIcon,
    MessageSquareIcon,
    MicIcon,
    MicOffIcon,
    MinimizeIcon,
    MonitorOffIcon,
    MonitorUpIcon,
    PhoneOffIcon,
    SmilePlusIcon,
    UserIcon,
    VideoIcon,
    VideoOffIcon,
} from 'lucide-react'
import React, { useState } from 'react'
import toast from 'react-hot-toast'

const ControlBar = ({
    roomId,
    audioEnabled,
    videoEnabled,
    onToggleAudio,
    onToggleVideo,
    onToggleChat,
    onToggleParticipants,
    onToggleScreenShare,
    isScreenSharing,
    onToggleHandRaise,
    handRaised,
    onReaction,
    layout,
    onToggleLayout,
    isFullscreen,
    onToggleFullscreen,
    isChatOpen,
    isParticipantsOpen,
    unreadCount,
    participantCount,
    isHost,
    onLeave,
    onEndMeeting,
})  => {

    const [ copied, setCopied ] = useState(false)
    const [showReactions, setShowReactions] = useState(false)

    const copyMeetingId = async () =>{
        try {
            await navigator.clipboard.writeText(roomId)
            setCopied(true)
            toast.success("Meeting ID copied!")
            setTimeout(() => setCopied(false), 2000)
        } catch (error) {
            console.error("Could not copy meeting ID:", error)
            toast.error("Could not copy meeting ID")
        }
    }
  return (
    <footer className='z-40 grid min-h-[76px] w-full shrink-0 grid-cols-1 items-center border-t border-white/[0.08] bg-[#10172a]/95 px-2 pb-[calc(.5rem+env(safe-area-inset-bottom))] shadow-[0_-12px_40px_rgba(0,0,0,.2)] backdrop-blur-xl sm:pb-2 sm:grid-cols-[1fr_auto_1fr] sm:px-5'>
        <div className='hidden sm:flex items-center gap-3 justify-self-start'>
            <span className='font-mono text-[11px] font-medium tracking-wider text-slate-400'> Room · {roomId}</span>
            <button onClick={copyMeetingId}
            className='flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.06] p-2 text-xs font-medium text-slate-300 transition-all hover:bg-white/10 hover:text-white'>
                {copied ? <CheckIcon className='w-3.5 h-3.5 text-emerald-600'/> : <CopyIcon className='w-3.5 h-3.5'/>}
                <span>{copied ? "Copied" : "Copy ID"}</span>
            </button>
        </div>

        <div className='grid w-full min-w-0 max-w-full grid-cols-5 justify-items-center gap-1.5 px-1 py-2 sm:flex sm:w-auto sm:gap-2 sm:overflow-x-auto'>
            <button onClick={onToggleAudio}
            className={`shrink-0 rounded-xl border p-3 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${audioEnabled ? "bg-white/[0.06] hover:bg-white/10 text-slate-200 border-white/10" : "bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border-rose-400/20"}`}
            title={audioEnabled ? "Mute microphone (M)": "Unmute microphone (M)"} aria-label={audioEnabled ? "Mute microphone" : "Unmute microphone"}>
            {audioEnabled ? <MicIcon className='w-5 h-5'/> : <MicOffIcon className='w-5 h-5'/>}
            </button>

            <button onClick={onToggleVideo}
            className={`shrink-0 rounded-xl border p-3 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${videoEnabled ? "bg-white/[0.06] hover:bg-white/10 text-slate-200 border-white/10" : "bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border-rose-400/20"}`}
            title={videoEnabled ? "Turn camera off (V)": "Turn camera on (V)"} aria-label={videoEnabled ? "Turn camera off" : "Turn camera on"}>
            {videoEnabled ? <VideoIcon className='w-5 h-5'/> : <VideoOffIcon className='w-5 h-5'/>}
            </button>

            <button onClick={onToggleScreenShare}
            className={`shrink-0 rounded-xl border p-3 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${isScreenSharing ? "bg-primary text-white border-primary shadow-lg shadow-primary/20" : "bg-white/[0.06] hover:bg-white/10 text-slate-200 border-white/10"}`}
            title={isScreenSharing ? "Stop sharing screen (S)" : "Share screen (S)"} aria-label={isScreenSharing ? "Stop sharing screen" : "Share screen"}>
                {isScreenSharing ? <MonitorOffIcon className='w-5 h-5'/> : <MonitorUpIcon className='w-5 h-5'/>}
            </button>

            <button onClick={onToggleLayout}
            className={`shrink-0 rounded-xl border p-3 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${layout === "spotlight" ? "bg-primary text-white border-primary" : "bg-white/[0.06] hover:bg-white/10 text-slate-200 border-white/10"}`}
            title={layout === "spotlight" ? "Switch to grid layout" : "Switch to spotlight layout"}>
                <LayoutGridIcon className='w-5 h-5'/>
            </button>

            <button onClick={onToggleHandRaise}
            className={`shrink-0 rounded-xl border p-3 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${handRaised ? "bg-amber-300 text-slate-950 border-amber-300" : "bg-white/[0.06] hover:bg-white/10 text-slate-200 border-white/10"}`}
            title={handRaised ? "Lower hand" : "Raise hand"}>
                <HandIcon className='w-5 h-5'/>
            </button>

            <div className='relative shrink-0'>
                <button onClick={() => setShowReactions((open) => !open)}
                className='cursor-pointer rounded-xl border border-white/10 bg-white/[0.06] p-3 text-slate-200 transition-all hover:-translate-y-0.5 hover:bg-white/10'
                title="Send a reaction">
                    <SmilePlusIcon className='w-5 h-5'/>
                </button>
                {showReactions && (
                    <div className='fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 gap-1 rounded-full border border-slate-200 bg-white p-2 shadow-xl'>
                        {["👍", "❤️", "😂", "👏"].map((reaction) => (
                            <button
                                key={reaction}
                                type="button"
                                onClick={() => {
                                    onReaction(reaction);
                                    setShowReactions(false);
                                }}
                                className='flex size-10 items-center justify-center rounded-full text-xl transition-colors hover:bg-slate-100'
                                aria-label={`Send ${reaction} reaction`}
                            >
                                {reaction}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <button onClick={onToggleFullscreen}
            className='shrink-0 cursor-pointer rounded-xl border border-white/10 bg-white/[0.06] p-3 text-slate-200 transition-all hover:-translate-y-0.5 hover:bg-white/10'
            title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}>
                {isFullscreen ? <MinimizeIcon className='w-5 h-5'/> : <MaximizeIcon className='w-5 h-5'/>}
            </button>

            <button onClick={onToggleChat}
            className={`relative rounded-xl border p-3 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${
                isChatOpen
                ? "bg-primary text-white border-primary shadow-md shadow-primary/20" 
                : "bg-white/[0.06] hover:bg-white/10 text-slate-200 border-white/10"}`}
                title="Toggle in-meeting chat (C)" aria-label="Toggle chat">
                <MessageSquareIcon className='w-5 h-5'/>
                {unreadCount > 0 && !isChatOpen && (
                    <span className='absolute -top-1 -right-1 bg-primary text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-[#10172a] shadow-xs'>
                        {unreadCount}
                    </span>
                )}
            </button>


            <button onClick={onToggleParticipants}
            className={`relative rounded-xl border p-3 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer ${
                isParticipantsOpen
                ? "bg-primary text-white border-primary shadow-md shadow-primary/20" 
                : "bg-white/[0.06] hover:bg-white/10 text-slate-200 border-white/10"}`}
                title="Toggle participants (P)" aria-label="Toggle participants">
                <UserIcon className='w-5 h-5'/>
                    <span className='absolute -top-1 -right-1 bg-slate-700 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full border border-slate-600'>
                        {participantCount}
                    </span>
            </button>

            {isHost ? (
                <button onClick={onEndMeeting}
                className='ml-1 flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-400/30 bg-rose-500 px-3 py-3.5 text-xs font-semibold text-white shadow-lg shadow-rose-950/30 transition-all hover:-translate-y-0.5 hover:bg-rose-400 sm:ml-2 sm:px-4'
                title='End Meeting for All'>
                    <PhoneOffIcon className='w-5 h-5 '/>
                    <span className='hidden md:inline'>End Meeting</span>
                </button>
            ) : (
                <button onClick={onLeave}
                className='ml-1 cursor-pointer rounded-xl border border-rose-400/30 bg-rose-500 p-3.5 text-white shadow-lg shadow-rose-950/30 transition-all hover:-translate-y-0.5 hover:bg-rose-400 sm:ml-2'
                title='Leave Meeting'>
                    <PhoneOffIcon className='w-5 h-5 '/>
                </button>
            )}
        </div>

        <div className='hidden sm:block justify-self-end text-right'>
            <span className='text-xs font-medium text-slate-500'>MeetUp · Video room</span>
        </div>

    </footer>
  )
}

export default ControlBar
