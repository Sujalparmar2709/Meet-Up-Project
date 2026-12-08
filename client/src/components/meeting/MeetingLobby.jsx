import {
  CheckIcon,
  CopyIcon,
  MicIcon,
  MicOffIcon,
  VideoIcon,
  VideoOffIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

const MeetingLobby = ({
  meetingId,
  user,
  stream,
  previewLoading,
  audioEnabled,
  videoEnabled,
  devicesLoading,
  warning,
  onToggleAudio,
  onToggleVideo,
  onJoin,
}) => {
  const videoRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const hasVideoTrack = Boolean(
    stream?.getVideoTracks().some((track) => track.readyState === "live"),
  );

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.srcObject = stream || null;
      if (stream && videoEnabled) {
        video.play().catch((error) => console.error("Could not play camera preview:", error));
      }
    }
  }, [stream, videoEnabled]);

  const copyMeetingId = async () => {
    try {
      await navigator.clipboard.writeText(meetingId);
      setCopied(true);
      toast.success("Meeting code copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Could not copy meeting code:", error);
      toast.error("Could not copy meeting code");
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-white sm:px-8">
      <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl flex-col">
        <header className="mb-8 flex items-center justify-between">
          <div className="text-xl font-semibold tracking-tight">MeetUp</div>
          <button
            type="button"
            onClick={copyMeetingId}
            className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2.5 font-mono text-sm text-slate-200 transition-colors hover:bg-white/10"
            title="Copy meeting code"
            aria-label="Copy meeting code"
          >
            {copied ? <CheckIcon size={16} className="text-emerald-400" /> : <CopyIcon size={16} />}
            {meetingId}
          </button>
        </header>

        <div className="grid flex-1 items-center gap-8 lg:grid-cols-[1.5fr_1fr]">
          <section className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900 shadow-2xl">
            <div className="relative aspect-video">
              {stream && videoEnabled && hasVideoTrack ? (
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="h-full w-full -scale-x-100 object-cover"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-gradient-to-br from-slate-800 to-slate-950">
                  {user?.image ? (
                    <img
                      src={user.image}
                      alt=""
                      className="size-24 rounded-full object-cover ring-4 ring-white/10"
                    />
                  ) : (
                    <div className="flex size-24 items-center justify-center rounded-full bg-blue-500/15 text-3xl font-semibold text-blue-200 ring-1 ring-blue-300/30">
                      {user?.name?.charAt(0)?.toUpperCase() || "U"}
                    </div>
                  )}
                  <span className="text-sm text-slate-300">
                    {previewLoading && !hasVideoTrack
                      ? "Starting camera preview..."
                      : !hasVideoTrack
                        ? "Camera not connected — select the camera button to enable it"
                        : "Camera is off"}
                  </span>
                </div>
              )}
              <div className="absolute bottom-4 left-4 rounded-full border border-white/10 bg-black/50 px-3 py-1.5 text-sm backdrop-blur">
                {user?.name || "You"}
              </div>
              {!audioEnabled && (
                <div className="absolute right-4 top-4 rounded-full bg-rose-500/90 px-3 py-1.5 text-xs font-medium">
                  Microphone off
                </div>
              )}
            </div>
            <div className="flex items-center justify-center gap-4 border-t border-white/10 p-4">
              <button
                type="button"
                onClick={onToggleAudio}
                disabled={devicesLoading}
                aria-label={audioEnabled ? "Mute microphone" : "Unmute microphone"}
                className={`flex size-14 items-center justify-center rounded-full transition-colors disabled:cursor-wait disabled:opacity-50 ${
                  audioEnabled ? "bg-white/10 hover:bg-white/20" : "bg-rose-500 text-white hover:bg-rose-600"
                }`}
              >
                {audioEnabled ? <MicIcon size={20} /> : <MicOffIcon size={20} />}
              </button>
              <button
                type="button"
                onClick={onToggleVideo}
                disabled={devicesLoading}
                aria-label={videoEnabled ? "Turn camera off" : "Turn camera on"}
                className={`flex size-14 items-center justify-center rounded-full transition-colors disabled:cursor-wait disabled:opacity-50 ${
                  videoEnabled ? "bg-white/10 hover:bg-white/20" : "bg-rose-500 text-white hover:bg-rose-600"
                }`}
              >
                {videoEnabled ? <VideoIcon size={20} /> : <VideoOffIcon size={20} />}
              </button>
            </div>
          </section>

          <section className="text-center lg:text-left">
            {warning && <div role="alert" className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-300/20 bg-amber-300/[0.08] p-4 text-left text-sm leading-6 text-amber-100"><span className="mt-0.5 text-amber-300" aria-hidden="true">⚠</span><span>{warning}</span></div>}
            <p className="text-base font-semibold uppercase tracking-[0.18em] text-blue-300">
              Before you join
            </p>
            <h1 className="mt-4 text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
              Ready to meet?
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-slate-300">
              Check your camera and microphone before you join. You can change either setting during the meeting.
            </p>
            <button
              type="button"
              onClick={onJoin}
              disabled={previewLoading}
              className="mt-8 rounded-full bg-blue-600 px-10 py-4 text-base font-semibold text-white shadow-lg shadow-blue-950/40 transition-colors hover:bg-blue-500 disabled:cursor-wait disabled:opacity-60"
            >
              {previewLoading ? "Preparing preview..." : "Join now"}
            </button>
          </section>
        </div>
      </div>
    </main>
  );
};

export default MeetingLobby;
