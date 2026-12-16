import { useContext, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import AuthContext from "../contexts/AuthContext.jsx";
import Header from "../components/Header.jsx";
import { useMedia } from "../contexts/MediaContext.jsx";
import socket from "../socket/socket.js";
import getInitials from "../utils/getInitials.js";
import ParticipantTile from "../components/ParticipantTile.jsx";
import CallHeader from "../components/CallHeader.jsx";
import JoinPanel from "../components/JoinPanel.jsx";
import LobbyPreview from "../components/LobbyPreview.jsx";
import CallStage from "../components/CallStage.jsx";

export default function MeetingPage({ meeting }) {
  const { roomId } = useParams();
  const { user } = useContext(AuthContext);

  const [isCallMode, setIsCallMode] = useState(false);
  const [remoteParticipant, setRemoteParticipant] = useState(null);
  const [isSwapped, setIsSwapped] = useState(false); // true = you are the big tile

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

  const mediaReady =
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia);
  const name = user?.userName?.trim() || "You";
  const meetingCode = meeting?.roomId || roomId;
  const displayRoomId = meetingCode;

  useEffect(() => {
    function handleExistingParticipants(data) {
      setRemoteParticipant(data.find((p) => p.userId !== user?.userId) || null);
    }

    function handleUserJoined(data) {
      if (data.userId === user?.userId) return;
      // Keep the first guest; only refresh it if the same person rejoins.
      setRemoteParticipant((prev) =>
        !prev || prev.userId === data.userId ? data : prev,
      );
    }

    function handleUserLeft(data) {
      setRemoteParticipant((prev) =>
        prev?.userId === data.userId ? null : prev,
      );
      setIsSwapped(false);
    }

    function handleRoomFull() {
      toast.error("This call already has two people.", { id: "room-full" });
      socket.disconnect();
      setIsCallMode(false); // back to the lobby
      setRemoteParticipant(null);
      setIsSwapped(false);
    }

    socket.on("existing-participants", handleExistingParticipants);
    socket.on("user-joined", handleUserJoined);
    socket.on("user-left", handleUserLeft);
    socket.on("room-full", handleRoomFull);

    return () => {
      socket.off("existing-participants", handleExistingParticipants);
      socket.off("user-joined", handleUserJoined);
      socket.off("user-left", handleUserLeft);
      socket.off("room-full", handleRoomFull);
    };
  }, [user]);

  useEffect(() => {
    if (mediaError) toast.error(mediaError);
  }, [mediaError]);

  function joinMeeting() {
    if (socket.connected) {
      socket.emit("join-room", { meetingCode, user });
      setIsCallMode(true);
      return;
    }

    socket.once("connect", () => {
      socket.emit("join-room", { meetingCode, user });
      setIsCallMode(true);
    });

    socket.once("connect_error", (error) => {
      toast.error(error.message || "Could not join meeting.");
    });

    socket.connect();
  }

  function leaveMeeting() {
    socket.disconnect();
    setIsCallMode(false);
    setRemoteParticipant(null);
    setIsSwapped(false);
  }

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
    stream: null, // no remote media without a connection
    cameraEnabled: false,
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

  function renderMediaControls() {
    return (
      <div className="flex items-center justify-center gap-2.5 sm:gap-3">
        <button
          aria-label={cameraEnabled ? "Turn camera off" : "Turn camera on"}
          aria-busy={cameraBusy}
          aria-pressed={cameraEnabled}
          className={`grid size-12 place-items-center rounded-full shadow-md ring-1 transition duration-150 hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60 ${
            isCallMode
              ? cameraEnabled
                ? "bg-[#262e31] text-white ring-white/15 hover:bg-[#313b3f]"
                : "bg-[#c84b44] text-white ring-[#e0655e]/40 hover:bg-[#b53e37]"
              : cameraEnabled
                ? "bg-white text-ink ring-black/10 hover:bg-[#f7faf6]"
                : "bg-[#dc5b4f] text-white ring-[#e56d61]/30 hover:bg-[#ca4d42]"
          }`}
          disabled={!mediaReady || cameraBusy}
          onClick={toggleCamera}
          type="button"
        >
          {cameraBusy ? (
            <span
              aria-hidden="true"
              className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent"
            />
          ) : (
            <span
              aria-hidden="true"
              className="material-icons"
              style={{ fontSize: "20px" }}
            >
              {cameraEnabled ? "videocam" : "videocam_off"}
            </span>
          )}
        </button>

        <button
          aria-label={micEnabled ? "Mute microphone" : "Unmute microphone"}
          aria-busy={micBusy}
          aria-pressed={micEnabled}
          className={`grid size-12 place-items-center rounded-full shadow-md ring-1 transition duration-150 hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60 ${
            isCallMode
              ? micEnabled
                ? "bg-[#262e31] text-white ring-white/15 hover:bg-[#313b3f]"
                : "bg-[#c84b44] text-white ring-[#e0655e]/40 hover:bg-[#b53e37]"
              : micEnabled
                ? "bg-white text-ink ring-black/10 hover:bg-[#f7faf6]"
                : "bg-[#dc5b4f] text-white ring-[#e56d61]/30 hover:bg-[#ca4d42]"
          }`}
          disabled={!mediaReady || micBusy}
          onClick={toggleMic}
          type="button"
        >
          {micBusy ? (
            <span
              aria-hidden="true"
              className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent"
            />
          ) : (
            <span
              aria-hidden="true"
              className="material-icons"
              style={{ fontSize: "20px" }}
            >
              {micEnabled ? "mic" : "mic_off"}
            </span>
          )}
        </button>

        {isCallMode && (
          <button
            aria-label="End call and return to preview"
            className="grid h-12 w-14 place-items-center rounded-full bg-[#d9463e] text-white shadow-md ring-1 ring-[#f0675f]/30 transition duration-150 hover:-translate-y-0.5 hover:bg-[#be362f]"
            onClick={leaveMeeting}
            type="button"
          >
            <span
              aria-hidden="true"
              className="material-icons"
              style={{ fontSize: "20px" }}
            >
              call_end
            </span>
          </button>
        )}
      </div>
    );
  }

  const meetingLink =
    typeof window === "undefined"
      ? ""
      : `${window.location.origin}/meeting/${roomId}`;
  const initials = getInitials(name);

  return (
    <div
      className={`relative overflow-hidden ${
        isCallMode
          ? "h-dvh bg-[#0e1514] text-white"
          : "min-h-screen bg-cream text-ink"
      }`}
    >
      {!isCallMode && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_12%_25%,rgba(246,227,201,0.65),transparent_36%),radial-gradient(ellipse_at_88%_16%,rgba(220,237,214,0.85),transparent_40%)]"
        />
      )}

      {isCallMode ? (
        <CallHeader meetingCode={meetingCode} meetingLink={meetingLink} />
      ) : (
        <Header />
      )}

      <main
        className={
          isCallMode
            ? "relative flex h-[calc(100dvh-64px)] min-h-0 w-full flex-col overflow-hidden"
            : "relative mx-auto grid min-h-[calc(100vh-64px)] max-w-6xl items-center gap-7 px-5 py-8 sm:px-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.55fr)] lg:gap-10 lg:py-12"
        }
      >
        <section
          aria-label={isCallMode ? "Meeting participants" : undefined}
          aria-labelledby={isCallMode ? undefined : "meeting-preview-title"}
          className={
            isCallMode ? "flex h-full min-h-0 w-full flex-col" : "min-w-0"
          }
        >
          {/* PRE-JOIN LOBBY PREVIEW */}
          {!isCallMode ? (
            <LobbyPreview user={user} />
          ) : (
            <CallStage
              user={user}
              remoteParticipant={remoteParticipant}
              onLeave={leaveMeeting}
            />
          )}
        </section>

        {/* RIGHT SIDEBAR (LOBBY ONLY) */}
        {!isCallMode && (
          <JoinPanel
            name={name}
            meetingCode={meetingCode}
            meetingLink={meetingLink}
            joinMeeting={joinMeeting}
            initials={initials}
          />
        )}
      </main>
    </div>
  );
}
