import getInitials from "../utils/getInitials.js";
import { useEffect, useRef } from "react";

export default function ParticipantTile({
  participant,
  isLocal,
  isMain = false,
  stream,
  cameraEnabled,
  micEnabled,
  cameraStatus,
  isCallMode,
  onSelect,
}) {
  const videoRef = useRef(null);
  const displayName =
    participant?.userName?.trim() || (isLocal ? "You" : "Participant");
  const initials = getInitials(displayName);
  const hasVideo = Boolean(stream && cameraEnabled);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = hasVideo ? stream : null;
    }
  }, [hasVideo, stream]);

  return (
    <div
      onClick={onSelect}
      role={onSelect ? "button" : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onKeyDown={(e) => {
        if (onSelect && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onSelect();
        }
      }}
      aria-label={onSelect ? `Swap view to ${displayName}` : undefined}
      className={`group relative isolate h-full w-full overflow-hidden rounded-2xl border border-white/10 bg-[#1c2427] transition-all duration-200 ${
        isMain ? "shadow-2xl" : "shadow-md"
      } ${onSelect ? "cursor-pointer hover:border-emerald-400/40" : ""}`}
    >
      {hasVideo ? (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className={`absolute inset-0 size-full object-cover ${
            isLocal ? "-scale-x-100" : ""
          }`}
        />
      ) : (
        <div
          className={`absolute inset-0 grid place-items-center ${
            isCallMode
              ? "bg-[radial-gradient(circle_at_50%_40%,#2b363a,#181f22_72%)]"
              : "bg-[radial-gradient(circle_at_50%_38%,#e5f0e4,#c7d8c5_75%)]"
          }`}
        >
          <div className="flex flex-col items-center gap-2.5">
            <span
              className={`grid place-items-center rounded-full font-bold transition-transform duration-200 ${
                onSelect ? "group-hover:scale-105" : ""
              } ${
                isMain || !isCallMode
                  ? "size-20 border-4 border-white/80 bg-[#f2d4ba] text-xl text-[#865440] shadow-[0_12px_30px_rgba(52,75,61,0.14)] sm:size-24 sm:text-2xl"
                  : "size-12 bg-white/15 text-base text-white ring-1 ring-white/15 sm:size-14 sm:text-lg"
              }`}
            >
              {initials}
            </span>
            {!isCallMode && isLocal && (
              <span className="rounded-full bg-white/75 px-3 py-1 text-[11px] font-semibold text-[#2a463c] backdrop-blur-xs">
                {cameraStatus}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Top Overlay: Name & Mic Status */}
      <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-1 p-2 sm:p-3.5">
        <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-[#111719]/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
          {isCallMode && (
            <span
              className={`size-1.5 shrink-0 rounded-full ${
                micEnabled ? "bg-emerald-400" : "bg-rose-400"
              }`}
            />
          )}
          <span className="truncate">
            {isLocal && isCallMode ? `${displayName} (You)` : displayName}
          </span>
        </span>

        {isCallMode && (
          <span
            title={micEnabled ? "Mic on" : "Mic off"}
            className="grid size-7 shrink-0 place-items-center rounded-full bg-[#111719]/80 text-white/85 backdrop-blur-xs"
          >
            <span
              aria-hidden="true"
              className="material-icons"
              style={{ fontSize: "14px" }}
            >
              {micEnabled ? "mic" : "mic_off"}
            </span>
          </span>
        )}
      </div>
    </div>
  );
}