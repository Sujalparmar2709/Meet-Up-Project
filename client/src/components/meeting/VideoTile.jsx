import React, { useEffect, useRef, useState } from 'react'
import { HandIcon, MicOffIcon, MonitorUpIcon, UserIcon, VideoOffIcon } from 'lucide-react'

const VideoTile = ({
  stream,
  name,
  avatarUrl,
  isLocal = false,
  audioEnabled = true,
  videoEnabled = true,
  handRaised = false,
  screenSharing = false,
  reaction = null,
}) => {
  const videoRef = useRef(null)
  const [readyStream, setReadyStream] = useState(null)
  const videoReady = Boolean(stream && videoEnabled && readyStream === stream)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    video.srcObject = stream || null
    if (stream && videoEnabled) {
      video.play().catch((error) => console.error("Could not play meeting video:", error))
    }
  }, [stream, videoEnabled])

  const initial = name?.charAt(0) || <UserIcon className='h-8 w-8' />

  return (
    <div className='relative aspect-video w-full overflow-hidden rounded-2xl border
      border-slate-700 bg-slate-950 shadow-md'>
      {videoEnabled && (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={isLocal}
          onLoadedMetadata={(event) => {
            event.currentTarget.play().catch((error) => console.error("Could not start video playback:", error))
          }}
          onPlaying={() => setReadyStream(stream)}
          onError={(event) => console.error("Meeting video element error:", event.currentTarget.error)}
          className={`h-full w-full object-cover ${isLocal && !screenSharing ? '-scale-x-100' : ''} ${videoReady ? 'opacity-100' : 'opacity-0'}`}
        />
      )}

      {(!videoEnabled || !stream || !videoReady) && (
        <div className='absolute inset-0 flex items-center justify-center'>
          {avatarUrl ? (
            <img src={avatarUrl} alt='' className='h-full w-full object-cover' />
          ) : (
            <div className='flex h-20 w-20 items-center justify-center rounded-full
              border-2 border-indigo-400/40 bg-indigo-600/20 text-2xl font-bold
              uppercase text-indigo-300'>
              {initial}
            </div>
          )}
          {videoEnabled && stream && !videoReady && (
            <span className="absolute bottom-14 rounded-full bg-slate-900/80 px-3 py-1.5 text-xs text-white">
              Connecting camera…
            </span>
          )}
        </div>
      )}

      <div className='absolute bottom-3 left-3 flex items-center gap-1.5 rounded-lg
        border border-slate-600 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-white'>
        {isLocal ? `${name || 'You'}${name ? ' (You)' : ''}` : name || 'Participant'}
        {!audioEnabled && <MicOffIcon className='h-3.5 w-3.5 text-rose-400' />}
      </div>

      {!videoEnabled && (
        <div className='absolute bottom-3 right-3 flex items-center gap-1 rounded-full
          bg-slate-800/90 px-2.5 py-1 text-xs text-slate-300'>
          <VideoOffIcon className='h-3.5 w-3.5 text-rose-400' />
          Camera off
        </div>
      )}

      {screenSharing && (
        <div className='absolute left-3 top-3 flex items-center gap-1.5 rounded-full
          border border-white/10 bg-slate-900/80 px-2.5 py-1.5 text-xs text-white'>
          <MonitorUpIcon className='h-3.5 w-3.5 text-blue-300' />
          Sharing screen
        </div>
      )}

      {handRaised && (
        <div className='absolute right-3 top-3 rounded-full bg-amber-400 p-2 text-slate-950 shadow-lg'>
          <HandIcon className='h-4 w-4' />
        </div>
      )}

      {reaction && (
        <div className='absolute bottom-12 right-3 rounded-full bg-white/95 px-3 py-2 text-2xl shadow-lg'>
          {reaction}
        </div>
      )}
    </div>
  )
}

export default VideoTile