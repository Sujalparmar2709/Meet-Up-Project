import {
  CrownIcon,
  HandIcon,
  MicIcon,
  MicOffIcon,
  MonitorUpIcon,
  VideoIcon,
  VideoOffIcon,
  XIcon,
} from "lucide-react";
import React from "react";

const ParticipantList = ({
  isOpen,
  onClose,
  localUser,
  localAudio,
  localVideo,
  remoteUsers,
  meetingHostId,
  localHandRaised,
  localScreenSharing,
}) => {
  if (!isOpen) return null;

  const allParticipants = [
    {
      socketId: "local",
      userId: localUser?.id,
      userName: `${localUser?.name || "You"} (You)`,
      imageUrl: localUser?.image,
      audioEnabled: localAudio,
      videoEnabled: localVideo,
      handRaised: localHandRaised,
      screenSharing: localScreenSharing,
      isLocal: true,
    },
    ...remoteUsers,
  ];

  return (
    <aside className="animate-panel-in absolute inset-x-0 bottom-0 top-auto z-30 flex h-[min(72vh,560px)] w-full flex-col rounded-t-3xl border-t border-white/10 bg-[#111a2d]/[.98] text-white shadow-2xl backdrop-blur-xl sm:relative sm:inset-auto sm:h-full sm:w-80 sm:rounded-none sm:border-l sm:border-t-0">
      <div className="flex items-center justify-between border-b border-white/10 p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          {" "}
          Participants ({allParticipants.length})
        </h3>
        <button
          onClick={onClose}
          className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <XIcon className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 p-4 overflow-y-auto space-y-3">
        {allParticipants.map((p) => {
          const isHost = meetingHostId && p.userId === meetingHostId;

          return (
            <div
              key={p.socketId}
              className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3 shadow-xs transition-colors hover:bg-white/[0.07]"
            >
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center overflow-hidden rounded-full border border-indigo-300/20 bg-indigo-400/15 text-sm font-bold text-indigo-200 shadow-xs">
                  {p.imageUrl ? (
                    <img src={p.imageUrl} alt="" className="h-full w-full object-cover" />
                  ) : p.userName.charAt(0).toUpperCase()}
                </div>
                <div className="flex flex-col">
                  <span className="flex items-center gap-1.5 text-sm font-medium text-slate-100">
                    {p.userName}
                    {isHost && (
                      <CrownIcon
                        className="w-3.5 h-3.5 text-amber-500"
                        title="Host"
                      />
                    )}
                    {p.handRaised && <HandIcon className="w-3.5 h-3.5 text-amber-500" title="Hand raised" />}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                {p.screenSharing && <MonitorUpIcon className="size-4 text-blue-300" title="Sharing screen" />}
                {p.audioEnabled ? (
                  <MicIcon className="size-4 text-slate-300" />
                ) : (
                  <MicOffIcon className="w-4 h-4 text-rose-500" />
                )}
                {p.videoEnabled ? (
                  <VideoIcon className="size-4 text-slate-300" />
                ) : (
                  <VideoOffIcon className="w-4 h-4 text-rose-500" />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};

export default ParticipantList;
