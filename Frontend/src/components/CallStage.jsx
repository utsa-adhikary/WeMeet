import { useEffect, useMemo, useRef, useState } from "react";
import { useMedia } from "../contexts/MediaContext.jsx";
import ParticipantTile from "./ParticipantTile.jsx";
import MediaControls from "./MediaControlls.jsx";

export default function CallStage({
  user,
  remoteParticipant,
  remoteStream,
  leaveMeeting,
}) {
  const [isSwapped, setIsSwapped] = useState(false); // true = you are the big tile
  const remoteAudioRef = useRef(null);
  const {
    videoStream,
    isMicOn: micEnabled,
    isCameraOn: cameraEnabled,
  } = useMedia();

  // Reset the swap when the other person leaves or changes
  useEffect(() => {
    setIsSwapped(false);
  }, [remoteParticipant?.userId]);

  // Remote audio plays here, so it keeps working whatever the tiles show
  useEffect(() => {
    const audio = remoteAudioRef.current;
    if (!audio) return;
    audio.srcObject = remoteStream || null;
    if (remoteStream) {
      audio.play().catch((err) => {
        // AbortError just means a newer stream replaced this one
        if (err.name !== "AbortError") {
          console.error("Could not play remote audio:", err);
        }
      });
    }
  }, [remoteStream]);

  // The remote tile gets video only, so audio is never played twice
  const remoteVideoStream = useMemo(() => {
    const tracks = remoteStream?.getVideoTracks() ?? [];
    return tracks.length ? new MediaStream(tracks) : null;
  }, [remoteStream]);

  const localTileProps = {
    participant: user,
    isLocal: true,
    isCallMode: true,
    stream: videoStream,
    cameraEnabled,
    micEnabled,
  };

  const remoteTileProps = remoteParticipant && {
    participant: remoteParticipant,
    isLocal: false,
    isCallMode: true,
    stream: remoteVideoStream,
    // Uses cameraOn if your server sends it, otherwise shows any video track
    cameraEnabled: Boolean(remoteParticipant.cameraOn ?? remoteVideoStream),
    micEnabled: Boolean(remoteParticipant.micOn),
  };

  // Alone: you fill the stage. With a guest: one big tile, one small tile.
  const mainTileProps =
    remoteTileProps && !isSwapped ? remoteTileProps : localTileProps;
  const cornerTileProps = remoteTileProps
    ? isSwapped
      ? remoteTileProps
      : localTileProps
    : null;

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-[#121918]">
      <audio ref={remoteAudioRef} autoPlay />

      <div className="min-h-0 flex-1 p-3 sm:p-5">
        <div className="relative mx-auto h-full w-full max-w-6xl">
          <ParticipantTile
            key={mainTileProps.isLocal ? "local" : "remote"}
            isMain
            {...mainTileProps}
          />

          {cornerTileProps ? (
            <div className="absolute bottom-3 right-3 aspect-3/4 w-28 sm:bottom-4 sm:right-4 sm:aspect-video sm:w-64">
              <ParticipantTile
                key={cornerTileProps.isLocal ? "local" : "remote"}
                onSelect={() => setIsSwapped((prev) => !prev)}
                {...cornerTileProps}
              />
            </div>
          ) : (
            <div
              role="status"
              className="absolute inset-x-0 bottom-4 flex justify-center px-3"
            >
              <span className="rounded-full bg-[#111719]/85 px-4 py-2 text-xs font-medium text-white/85 backdrop-blur-xs">
                Waiting for the other person to join…
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom call bar */}
      <div className="relative flex h-18 shrink-0 items-center justify-center border-t border-white/10 bg-[#101716] px-4 sm:px-8">
        <div className="absolute left-5 hidden items-center gap-2 rounded-full border border-white/10 bg-white/4 px-3.5 py-1.5 text-xs font-medium text-white/70 sm:flex">
          <span
            className={`size-2 rounded-full ${
              remoteParticipant ? "bg-emerald-400" : "bg-amber-400"
            }`}
          />
          {remoteParticipant ? "Connected" : "Waiting"}
        </div>

        <MediaControls isCallMode leaveMeeting={leaveMeeting} />
      </div>
    </div>
  );
}