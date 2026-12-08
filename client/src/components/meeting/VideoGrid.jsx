import React from 'react'
import VideoTile from './VideoTile';

export const VideoGrid = ({
    localStream,
    screenStream,
    localUser,
    remoteUsers,
    audioEnabled,
    videoEnabled,
    layout = "grid",
    isScreenSharing = false,
    handRaised = false,
    localReaction = null,
}) => {
    const totalParticipants = 1 + remoteUsers.length
    const gridClass = totalParticipants === 1
        ? 'grid-cols-1'
        : totalParticipants <= 4
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-2 lg:grid-cols-3'
    const gridWidthClass = totalParticipants === 1 ? 'max-w-4xl' : 'max-w-6xl'

    const localTile = (
        <VideoTile
            stream={screenStream || localStream}
            name={localUser?.name || "You"}
            avatarUrl={localUser?.image}
            isLocal={true}
            audioEnabled={audioEnabled}
            videoEnabled={videoEnabled || isScreenSharing}
            handRaised={handRaised}
            screenSharing={isScreenSharing}
            reaction={localReaction}
        />
    )
    const remoteTiles = remoteUsers.map((remote) => (
        <VideoTile
            key={remote.socketId}
            stream={remote.stream}
            name={remote.userName}
            avatarUrl={remote.imageUrl}
            isLocal={false}
            audioEnabled={remote.audioEnabled}
            videoEnabled={remote.videoEnabled}
            handRaised={remote.handRaised}
            screenSharing={remote.screenSharing}
            reaction={remote.reaction}
        />
    ))

    if (layout === "spotlight" && remoteUsers.length > 0) {
        return (
            <div className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto bg-[radial-gradient(ellipse_at_top,rgba(88,101,242,.09),transparent_55%)] p-4 lg:flex-row lg:p-6'>
                <div className='flex min-h-0 flex-1 items-center justify-center'>
                    {remoteTiles[0]}
                </div>
                <div className='grid shrink-0 grid-cols-2 gap-3 lg:w-56 lg:grid-cols-1'>
                    {localTile}
                    {remoteTiles.slice(1)}
                </div>
            </div>
        )
    }

    return (
        <div className='flex min-h-0 flex-1 items-center justify-center overflow-y-auto bg-[radial-gradient(ellipse_at_top,rgba(88,101,242,.09),transparent_55%)] p-4 sm:p-6'>
            <div className={`grid w-full ${gridWidthClass} gap-4 ${gridClass} transition-all duration-300`}>
                {localTile}
                {remoteTiles}
            </div>
        </div>
    )
}
