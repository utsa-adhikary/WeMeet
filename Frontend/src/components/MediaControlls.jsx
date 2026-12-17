import { useMedia } from "../contexts/MediaContext";

function MediaButton({ enabled, busy, disabled, label, icon, isCallMode, onClick }) {
  const color = isCallMode
    ? enabled
      ? "bg-[#262e31] text-white ring-white/15 hover:bg-[#313b3f]"
      : "bg-[#c84b44] text-white ring-[#e0655e]/40 hover:bg-[#b53e37]"
    : enabled
      ? "bg-white text-ink ring-black/10 hover:bg-[#f7faf6]"
      : "bg-[#dc5b4f] text-white ring-[#e56d61]/30 hover:bg-[#ca4d42]";

  return (
    <button
      type="button"
      aria-label={label}
      aria-busy={busy}
      aria-pressed={enabled}
      disabled={disabled || busy}
      onClick={onClick}
      className={`grid size-12 place-items-center rounded-full shadow-md ring-1 transition duration-150 hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60 ${color}`}
    >
      {busy ? (
        <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        <span aria-hidden="true" className="material-icons" style={{ fontSize: "20px" }}>
          {icon}
        </span>
      )}
    </button>
  );
}

export default function MediaControls({ isCallMode = false, leaveMeeting }) {
  const { isMicOn, isCameraOn, cameraBusy, micBusy, toggleCamera, toggleMic } = useMedia();
  const mediaReady = Boolean(navigator.mediaDevices?.getUserMedia);

  return (
    <div className="flex items-center justify-center gap-2.5 sm:gap-3">
      <MediaButton
        enabled={isCameraOn}
        busy={cameraBusy}
        disabled={!mediaReady}
        isCallMode={isCallMode}
        onClick={toggleCamera}
        label={isCameraOn ? "Turn camera off" : "Turn camera on"}
        icon={isCameraOn ? "videocam" : "videocam_off"}
      />
      <MediaButton
        enabled={isMicOn}
        busy={micBusy}
        disabled={!mediaReady}
        isCallMode={isCallMode}
        onClick={toggleMic}
        label={isMicOn ? "Mute microphone" : "Unmute microphone"}
        icon={isMicOn ? "mic" : "mic_off"}
      />
      {isCallMode && (
        <button
          type="button"
          aria-label="End call and return to preview"
          onClick={leaveMeeting}
          className="grid h-12 w-14 place-items-center rounded-full bg-[#d9463e] text-white shadow-md ring-1 ring-[#f0675f]/30 transition duration-150 hover:-translate-y-0.5 hover:bg-[#be362f]"
        >
          <span aria-hidden="true" className="material-icons" style={{ fontSize: "20px" }}>
            call_end
          </span>
        </button>
      )}
    </div>
  );
}