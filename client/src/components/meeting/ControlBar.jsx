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
    <footer className='z-40 grid h-20 min-h-20 w-full shrink-0 grid-cols-1 items-center border-t border-slate-200/80 bg-white/90 px-2 shadow-lg shadow-slate-200/50 backdrop-blur-md sm:grid-cols-[1fr_auto_1fr] sm:px-6'>
        <div className='hidden sm:flex items-center gap-3 justify-self-start'>
            <span className='text-xs font-medium text-slate-600 font-mono tracking-wider'> Id: {roomId}</span>
            <button onClick={copyMeetingId}
            className='p-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 hover:text-slate-900 flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-all'>
                {copied ? <CheckIcon className='w-3.5 h-3.5 text-emerald-600'/> : <CopyIcon className='w-3.5 h-3.5'/>}
                <span>{copied ? "Copied" : "Copy ID"}</span>
            </button>
        </div>

        <div className='flex w-full min-w-0 max-w-full items-center justify-self-center gap-2 overflow-x-auto px-1 sm:w-auto'>
            <button onClick={onToggleAudio}
            className={`shrink-0 p-3 rounded-2xl transition-all cursor-pointer border ${audioEnabled ? "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 shadow-xs" : "bg-rose-50 hover:bg-rose-100 text-rose-600 border-rose-200 shadow-xs"}`}
            title={audioEnabled ? "Mute Microphone": "Unmute Microphone"}>
            {audioEnabled ? <MicIcon className='w-5 h-5'/> : <MicOffIcon className='w-5 h-5'/>}
            </button>

            <button onClick={onToggleVideo}
            className={`shrink-0 p-3 rounded-2xl transition-all cursor-pointer border ${videoEnabled? "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 shadow-xs" : "bg-rose-50 hover:bg-rose-100 text-rose-600 border-rose-200 shadow-xs"}`}
            title={videoEnabled ? "Turn Off Camera": "Turn On Camera"}>
            {videoEnabled ? <VideoIcon className='w-5 h-5'/> : <VideoOffIcon className='w-5 h-5'/>}
            </button>

            <button onClick={onToggleScreenShare}
            className={`shrink-0 p-3 rounded-2xl transition-all cursor-pointer border ${isScreenSharing ? "bg-blue-600 text-white border-blue-600" : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300"}`}
            title={isScreenSharing ? "Stop sharing screen" : "Share screen"}>
                {isScreenSharing ? <MonitorOffIcon className='w-5 h-5'/> : <MonitorUpIcon className='w-5 h-5'/>}
            </button>

            <button onClick={onToggleLayout}
            className={`shrink-0 p-3 rounded-2xl transition-all cursor-pointer border ${layout === "spotlight" ? "bg-blue-600 text-white border-blue-600" : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300"}`}
            title={layout === "spotlight" ? "Switch to grid layout" : "Switch to spotlight layout"}>
                <LayoutGridIcon className='w-5 h-5'/>
            </button>

            <button onClick={onToggleHandRaise}
            className={`shrink-0 p-3 rounded-2xl transition-all cursor-pointer border ${handRaised ? "bg-amber-400 text-slate-950 border-amber-400" : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300"}`}
            title={handRaised ? "Lower hand" : "Raise hand"}>
                <HandIcon className='w-5 h-5'/>
            </button>

            <div className='relative shrink-0'>
                <button onClick={() => setShowReactions((open) => !open)}
                className='p-3 rounded-2xl transition-all cursor-pointer border bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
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
            className='shrink-0 p-3 rounded-2xl transition-all cursor-pointer border bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300'
            title={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}>
                {isFullscreen ? <MinimizeIcon className='w-5 h-5'/> : <MaximizeIcon className='w-5 h-5'/>}
            </button>

            <button onClick={onToggleChat}
            className={`relative p-3.5 rounded-2xl transition-all cursor-pointer border ${
                isChatOpen
                ? "bg-primary text-white border-primary shadow-md shadow-primary/20" 
                : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 shadow-xs"}`}
                title="Toggle In-Meeting Chat">
                <MessageSquareIcon className='w-5 h-5'/>
                {unreadCount > 0 && !isChatOpen && (
                    <span className='absolute -top-1 -right-1 bg-primary text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-xs'>
                        {unreadCount}
                    </span>
                )}
            </button>


            <button onClick={onToggleParticipants}
            className={`relative p-3.5 rounded-2xl transition-all cursor-pointer border ${
                isParticipantsOpen
                ? "bg-primary text-white border-primary shadow-md shadow-primary/20" 
                : "bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-300 shadow-xs"}`}
                title="Toggle Participants List">
                <UserIcon className='w-5 h-5'/>
                    <span className='absolute -top-1 -right-1 bg-slate-200 text-slate-800 text-[10px] font-bold px-1.5 py-0.5 rounded-full border border-slate-300'>
                        {participantCount}
                    </span>
            </button>

            {isHost ? (
                <button onClick={onEndMeeting}
                className='p-3.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/25 transition-all cursor-pointer border border-red-500 ml-2 font-medium text-xs flex items-center gap-1.5'
                title='End Meeting for All'>
                    <PhoneOffIcon className='w-5 h-5 '/>
                    <span className='hidden md:inline'>End Meeting</span>
                </button>
            ) : (
                <button onClick={onLeave}
                className='p-3.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/25 transition-all cursor-pointer border border-red-500 ml-2'
                title='Leave Meeting'>
                    <PhoneOffIcon className='w-5 h-5 '/>
                </button>
            )}
        </div>

        <div className='hidden sm:block justify-self-end text-right'>
            <span className='font-medium text-slate-400'>MeetUp Room </span>
        </div>

    </footer>
  )
}

export default ControlBar