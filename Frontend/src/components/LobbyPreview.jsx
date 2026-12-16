
import { useMedia } from "../contexts/MediaContext";
import ParticipantTile from "./ParticipantTile";
import MediaControls from "./MediaControlls";
export default function LobbyPreview({user}) {
  const {
    videoStream,
    isMicOn: micEnabled,
    isCameraOn: cameraEnabled,
    cameraBusy,
    micBusy,
    cameraStatus,
    mediaError,
    toggleCamera,
    toggleMic,
  } = useMedia();
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="mb-2 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-brand">
            <span className="size-1.5 rounded-full bg-[#58a987]" />
            Ready when you are
          </span>
          <h1
            className="mb-0 font-[Manrope,ui-sans-serif,system-ui] text-3xl font-semibold tracking-tighter text-ink sm:text-4xl"
            id="meeting-preview-title"
          >
            Check your setup
          </h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-[#dfe6dc] bg-white/85 px-3.5 py-1.5 text-[11px] font-semibold text-muted shadow-2xs">
          <span
            className={`size-2 rounded-full ${
              cameraEnabled ? "bg-emerald-500" : "bg-slate-400"
            }`}
          />
          {cameraStatus}
        </span>
      </div>

      <div className="relative overflow-hidden rounded-[30px] border border-white/80 bg-[#173b32] p-2.5 shadow-[0_24px_70px_rgba(23,59,50,0.16)] ring-1 ring-[#173b32]/10 sm:p-3">
        <div className="relative isolate aspect-16/10 overflow-hidden rounded-[22px] bg-[#dce4d5]">
          <ParticipantTile
            participant={user}
            isLocal={true}
            isCallMode={false}
            stream={videoStream}
            cameraEnabled={cameraEnabled}
            micEnabled={micEnabled}
            cameraStatus={cameraStatus}
          />
          <div className="absolute inset-x-3 bottom-3 flex justify-center sm:bottom-4">
            <div className="rounded-full bg-[#102922]/55 px-3 py-2 backdrop-blur-md ring-1 ring-white/15">
              <MediaControls/>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
