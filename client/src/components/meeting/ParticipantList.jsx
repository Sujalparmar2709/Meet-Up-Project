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
    <aside className="absolute inset-y-0 right-0 z-30 flex h-full w-full flex-col border border-slate-200 bg-white shadow-2xl sm:relative sm:inset-auto sm:w-80 animate-in slide-in-from-right duration-200">
      <div className="p-4 border-b border-slate-200 flex items-center justify-between">
        <h3 className="font-medium text-slate-900 text-base flex items-center gap-2">
          {" "}
          Participants ({allParticipants.length})
        </h3>
        <button
          onClick={onClose}
          className="p-1.5 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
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
              className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200 shadow-xs"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 overflow-hidden rounded-full bg-primary-light border border-primary-border text-primary font-bold flex items-center justify-center text-sm shadow-xs">
                  {p.imageUrl ? (
                    <img src={p.imageUrl} alt="" className="h-full w-full object-cover" />
                  ) : p.userName.charAt(0).toUpperCase()}
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-slate-800 flex items-center gap-1.5">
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
              <div className="flex items-center gap-2 text-slate-500">
                {p.screenSharing && <MonitorUpIcon className="w-4 h-4 text-blue-600" title="Sharing screen" />}
                {p.audioEnabled ? (
                  <MicIcon className="w-4 h-4 text-slate-600" />
                ) : (
                  <MicOffIcon className="w-4 h-4 text-rose-500" />
                )}
                {p.videoEnabled ? (
                  <VideoIcon className="w-4 h-4 text-slate-600" />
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
