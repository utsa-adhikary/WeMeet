import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import copyText from "../utils/copyText.js";
import AuthContext from "../contexts/AuthContext.jsx";
import Header from "../components/Header.jsx";
import { useMedia } from "../contexts/MediaContext.jsx";
import socket from "../socket/socket.js";

function getInitials(name = "Participant") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function ParticipantTile({
  participant,
  isLocal,
  isFocused,
  isSpotlightMain = false,
  stream,
  cameraEnabled,
  micEnabled,
  cameraStatus,
  isCallMode,
  onFocus,
}) {
  const videoRef = useRef(null);
  const displayName = isLocal
    ? participant?.userName?.trim() || "You"
    : participant?.userName?.trim() || "Participant";
  const initials = getInitials(displayName);
  const hasVideo = Boolean(stream && cameraEnabled);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = hasVideo ? stream : null;
    }
  }, [hasVideo, stream]);

  return (
    <div
      onClick={onFocus}
      role={onFocus ? "button" : undefined}
      tabIndex={onFocus ? 0 : undefined}
      onKeyDown={(e) => {
        if (onFocus && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onFocus();
        }
      }}
      aria-label={onFocus ? `Focus on ${displayName}` : undefined}
      className={`group relative isolate overflow-hidden border border-white/10 bg-[#1c2427] transition-all duration-200 ${
        isSpotlightMain
          ? "h-full w-full rounded-2xl shadow-2xl"
          : "h-full w-full rounded-2xl shadow-md"
      } ${onFocus ? "cursor-pointer hover:border-emerald-400/40" : ""}`}
    >
      {hasVideo ? (
        <video
          ref={videoRef}
          autoPlay
          muted={isLocal}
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
                onFocus ? "group-hover:scale-105" : ""
              } ${
                isSpotlightMain || !isCallMode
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
      <div className="absolute inset-x-0 top-0 flex items-start justify-between p-2.5 sm:p-3.5">
        <span className="inline-flex max-w-[75%] items-center gap-1.5 rounded-full bg-[#111719]/80 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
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
          <div className="flex items-center gap-1.5">
            {isFocused && (
              <span className="hidden rounded-full bg-emerald-500/20 px-2.5 py-1 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30 sm:inline-block">
                Pinned
              </span>
            )}
            <span
              title={micEnabled ? "Mic on" : "Mic off"}
              className="grid size-7 place-items-center rounded-full bg-[#111719]/80 text-white/85 backdrop-blur-xs"
            >
              <span
                aria-hidden="true"
                className="material-icons"
                style={{ fontSize: "14px" }}
              >
                {micEnabled ? "mic" : "mic_off"}
              </span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function MeetingPage({ meeting }) {
  const { roomId } = useParams();
  const { user } = useContext(AuthContext);

  const [isCallMode, setIsCallMode] = useState(false);
  const [layoutMode, setLayoutMode] = useState("grid"); // "grid" | "spotlight"
  const [focusedParticipantId, setFocusedParticipantId] = useState(null);
  const [isParticipantPickerOpen, setIsParticipantPickerOpen] = useState(false);
  const pickerRef = useRef(null);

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

  const [participants, setParticipants] = useState([]);
  // Placeholder map for remote WebRTC streams: { [userId]: MediaStream }
  const [remoteStreams] = useState({});

  const participantsCount = participants.length;

  // Close overflow picker on outside click
  useEffect(() => {
    if (!isParticipantPickerOpen) return;
    function handleClickOutside(e) {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setIsParticipantPickerOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isParticipantPickerOpen]);

  useEffect(() => {
    function handleExistingParticipants(data) {
      const allParticipants = [...data, user].filter(Boolean);
      const unique = allParticipants.filter(
        (participant, index, self) =>
          index ===
          self.findIndex((entry) => entry.userId === participant.userId)
      );
      setParticipants(unique);
    }

    function handleUserJoined(data) {
      setParticipants((prev) => {
        if (prev.some((p) => p.userId === data.userId)) return prev;
        return [...prev, data];
      });
    }

    function handleUserLeft(data) {
      setParticipants((prev) =>
        prev.filter((participant) => participant.userId !== data.userId)
      );
      setFocusedParticipantId((prevId) =>
        prevId === data.userId ? null : prevId
      );
    }

    socket.on("existing-participants", handleExistingParticipants);
    socket.on("user-joined", handleUserJoined);
    socket.on("user-left", handleUserLeft);

    return () => {
      socket.off("existing-participants", handleExistingParticipants);
      socket.off("user-joined", handleUserJoined);
      socket.off("user-left", handleUserLeft);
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
    setParticipants([]);
    setFocusedParticipantId(null);
    setIsParticipantPickerOpen(false);
  }

  function handleSelectFocus(participantId) {
    setFocusedParticipantId(participantId);
    setLayoutMode("spotlight");
    setIsParticipantPickerOpen(false);
  }

  // Determine who should be spotlighted when in Spotlight mode:
  // 1. Explicitly pinned participant
  // 2. If 2 people in call, default to the remote guest (not yourself)
  // 3. Fallback to first available participant or local user
  const focusedParticipant = useMemo(() => {
    if (focusedParticipantId) {
      const pinned = participants.find(
        (p) => p.userId === focusedParticipantId
      );
      if (pinned) return pinned;
    }
    if (participants.length === 2) {
      const remote = participants.find((p) => p.userId !== user?.userId);
      if (remote) return remote;
    }
    return (
      participants.find((p) => p.userId === user?.userId) ||
      participants[0] ||
      user
    );
  }, [focusedParticipantId, participants, user]);

  // Stable ordering for filmstrip (keeps order consistent instead of jumping)
  const filmstripParticipants = useMemo(() => {
    return participants.filter(
      (p) => p.userId !== focusedParticipant?.userId
    );
  }, [participants, focusedParticipant]);

  const maxVisibleStripTiles = 3;
  const hasParticipantOverflow =
    filmstripParticipants.length > maxVisibleStripTiles;
  const visibleStripParticipants = hasParticipantOverflow
    ? filmstripParticipants.slice(0, maxVisibleStripTiles - 1)
    : filmstripParticipants;
  const overflowCount =
    filmstripParticipants.length - visibleStripParticipants.length;

  // Responsive grid columns for Gallery Grid mode
  const galleryGridClass = useMemo(() => {
    if (participantsCount <= 1) return "grid-cols-1 max-w-4xl";
    if (participantsCount === 2) return "grid-cols-1 sm:grid-cols-2 max-w-6xl";
    if (participantsCount <= 4) return "grid-cols-2 max-w-5xl";
    if (participantsCount <= 6) return "grid-cols-2 lg:grid-cols-3 max-w-6xl";
    return "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 max-w-7xl";
  }, [participantsCount]);

  function getMediaPropsForParticipant(participant) {
    const isLocal = !participant || participant.userId === user?.userId;
    return {
      isLocal,
      stream: isLocal ? videoStream : remoteStreams[participant.userId] || null,
      cameraEnabled: isLocal ? cameraEnabled : Boolean(participant?.cameraOn),
      micEnabled: isLocal ? micEnabled : Boolean(participant?.micOn),
    };
  }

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
        <header className="relative z-10 flex h-16 w-full items-center justify-between border-b border-white/10 bg-[#121918]/95 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <Link
              aria-label="WeMeet home"
              className="text-[22px] font-bold tracking-[-0.06em] text-white"
              to="/"
            >
              WeMeet
            </Link>
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 sm:inline-flex">
              <span className="size-1.5 rounded-full bg-emerald-400" />
              Live room
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Layout Mode Toggle (shown when multiple users are in call) */}
            {participantsCount > 1 && (
              <div
                role="group"
                aria-label="Layout view"
                className="flex items-center rounded-xl border border-white/10 bg-white/4 p-1"
              >
                <button
                  type="button"
                  onClick={() => setLayoutMode("grid")}
                  aria-pressed={layoutMode === "grid"}
                  title="Gallery Grid view"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    layoutMode === "grid"
                      ? "bg-white/15 text-white shadow-xs"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="material-icons"
                    style={{ fontSize: "15px" }}
                  >
                    grid_view
                  </span>
                  <span className="hidden md:inline">Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLayoutMode("spotlight")}
                  aria-pressed={layoutMode === "spotlight"}
                  title="Spotlight view"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                    layoutMode === "spotlight"
                      ? "bg-white/15 text-white shadow-xs"
                      : "text-white/60 hover:text-white"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="material-icons"
                    style={{ fontSize: "15px" }}
                  >
                    view_sidebar
                  </span>
                  <span className="hidden md:inline">Spotlight</span>
                </button>
              </div>
            )}

            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/4 px-3 py-1.5">
              <span
                aria-hidden="true"
                className="material-icons text-white/55"
                style={{ fontSize: "15px" }}
              >
                lock
              </span>
              <span className="font-mono text-xs font-semibold tracking-wider text-white">
                {displayRoomId}
              </span>
              <button
                aria-label="Copy meeting code"
                className="grid size-7 place-items-center rounded-lg text-white/70 transition hover:bg-white/10 hover:text-white"
                onClick={() =>
                  copyText(displayRoomId || "", "Meeting code copied")
                }
                type="button"
              >
                <span
                  aria-hidden="true"
                  className="material-icons"
                  style={{ fontSize: "15px" }}
                >
                  content_copy
                </span>
              </button>
            </div>

            <button
              aria-label="Copy meeting link"
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-white/10 bg-white/4 px-2.5 text-white/75 transition hover:bg-white/10 hover:text-white"
              onClick={() => copyText(meetingLink, "Meeting link copied")}
              title="Copy meeting link"
              type="button"
            >
              <span
                aria-hidden="true"
                className="material-icons"
                style={{ fontSize: "15px" }}
              >
                link
              </span>
              <span className="hidden text-xs font-medium sm:inline">
                Copy link
              </span>
            </button>
          </div>
        </header>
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
          {!isCallMode && (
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
          )}

          {/* PRE-JOIN LOBBY PREVIEW */}
          {!isCallMode ? (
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
                    {renderMediaControls()}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* LIVE CALL STAGE */
            <div className="flex h-full min-h-0 w-full flex-col justify-between bg-[#121918]">
              {layoutMode === "grid" || participantsCount <= 1 ? (
                /* GALLERY GRID VIEW */
                <div className="flex min-h-0 flex-1 items-center justify-center p-3 sm:p-5">
                  <div
                    className={`grid h-full max-h-full w-full place-content-center gap-3 sm:gap-4 ${galleryGridClass}`}
                  >
                    {(participantsCount > 0 ? participants : [user]).map(
                      (participant) => {
                        const mediaProps =
                          getMediaPropsForParticipant(participant);
                        return (
                          <div
                            key={participant?.userId || "local"}
                            className="aspect-video w-full min-h-0"
                          >
                            <ParticipantTile
                              participant={participant}
                              isCallMode={true}
                              isFocused={
                                focusedParticipantId === participant?.userId
                              }
                              onFocus={
                                participantsCount > 1
                                  ? () => handleSelectFocus(participant?.userId)
                                  : undefined
                              }
                              {...mediaProps}
                            />
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              ) : (
                /* SPOTLIGHT + FILMSTRIP VIEW */
                <div className="flex min-h-0 flex-1 flex-col justify-center gap-3 p-3 sm:p-5">
                  <div className="mx-auto aspect-video max-h-[56vh] min-h-0 w-full max-w-4xl flex-1">
                    <ParticipantTile
                      participant={focusedParticipant}
                      isCallMode={true}
                      isSpotlightMain={true}
                      isFocused={Boolean(focusedParticipantId)}
                      {...getMediaPropsForParticipant(focusedParticipant)}
                    />
                  </div>

                  {filmstripParticipants.length > 0 && (
                    <div
                      role="group"
                      aria-label="Other participants"
                      className="mx-auto grid h-28 w-full max-w-4xl shrink-0 grid-cols-3 gap-2.5 sm:h-36 sm:gap-3.5"
                    >
                      {visibleStripParticipants.map((participant) => (
                        <ParticipantTile
                          key={participant.userId}
                          participant={participant}
                          isCallMode={true}
                          onFocus={() => handleSelectFocus(participant.userId)}
                          {...getMediaPropsForParticipant(participant)}
                        />
                      ))}

                      {hasParticipantOverflow && (
                        <button
                          aria-label={`Show ${overflowCount} more participants`}
                          className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-white/20 bg-[#202a28] text-white/85 transition hover:bg-[#2c3837]"
                          onClick={() => setIsParticipantPickerOpen(true)}
                          type="button"
                        >
                          <span className="text-xl font-semibold">
                            +{overflowCount}
                          </span>
                          <span className="text-[10px] font-medium text-white/60 sm:text-xs">
                            more
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* BOTTOM CALL BAR */}
              <div className="relative flex h-18 shrink-0 items-center justify-center border-t border-white/10 bg-[#101716] px-4 sm:px-8">
                <div className="absolute left-5 hidden items-center gap-2 text-xs text-white/70 sm:flex">
                  <button
                    type="button"
                    onClick={() =>
                      participantsCount > 1 &&
                      setIsParticipantPickerOpen((prev) => !prev)
                    }
                    className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/4 px-3.5 py-1.5 font-medium transition hover:bg-white/10"
                  >
                    <span className="size-2 rounded-full bg-emerald-400" />
                    {participantsCount} in call
                  </button>
                </div>

                {renderMediaControls()}

                {participantsCount > 1 && isParticipantPickerOpen && (
                  <div
                    ref={pickerRef}
                    aria-label="Choose participant to focus"
                    className="absolute bottom-full right-5 mb-3 max-h-64 w-60 overflow-y-auto rounded-xl border border-white/10 bg-[#202a28] p-1.5 shadow-xl"
                    role="listbox"
                  >
                    <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white/45">
                      Participants ({participantsCount})
                    </div>
                    {participants.map((participant) => {
                      const participantName =
                        participant.userName?.trim() || "Participant";
                      const isFocused =
                        layoutMode === "spotlight" &&
                        participant.userId === focusedParticipant?.userId;

                      return (
                        <button
                          aria-selected={isFocused}
                          className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${
                            isFocused
                              ? "bg-emerald-500/15 text-emerald-200"
                              : "text-white/80 hover:bg-white/10"
                          }`}
                          key={participant.userId}
                          onClick={() => handleSelectFocus(participant.userId)}
                          role="option"
                          type="button"
                        >
                          <span className="truncate">
                            {participant.userId === user?.userId
                              ? `${participantName} (You)`
                              : participantName}
                          </span>
                          {isFocused && (
                            <span
                              aria-hidden="true"
                              className="material-icons ml-2"
                              style={{ fontSize: "16px" }}
                            >
                              check
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* RIGHT SIDEBAR (LOBBY ONLY) */}
        <aside
          aria-label="Meeting join details"
          className={`w-full rounded-[28px] border border-[#e3e8de] bg-white/95 p-5 shadow-[0_18px_55px_rgba(23,59,50,0.08)] backdrop-blur-xs sm:p-7 ${
            isCallMode ? "hidden" : ""
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-brand">
              Sunday catch-up
            </span>
            <span className="rounded-full bg-[#eef5ec] px-2.5 py-0.5 text-[10px] font-semibold text-brand">
              Lobby
            </span>
          </div>

          <h2 className="mb-1.5 mt-2 text-2xl font-bold tracking-[-0.04em] text-ink">
            Join the call
          </h2>
          <p className="mb-6 text-sm leading-6 text-muted">
            Check your framing and audio before stepping into the room.
          </p>

          <div
            aria-label={`Joining as ${name}`}
            className="mb-5 flex items-center gap-3.5 rounded-2xl border border-[#e6ebe1] bg-[#f9fbf7] px-4 py-3"
          >
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-[#e3f0e4] text-xs font-bold text-brand ring-1 ring-brand/15"
            >
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                Joining as
              </span>
              <span className="block truncate text-sm font-bold text-ink">
                {name}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2.5 rounded-xl bg-brand px-5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(21,123,104,0.22)] transition duration-150 hover:-translate-y-0.5 hover:bg-brand-dark"
              onClick={joinMeeting}
              type="button"
            >
              Join now
              <span
                aria-hidden="true"
                className="material-icons"
                style={{ fontSize: "17px" }}
              >
                arrow_forward
              </span>
            </button>
            <Link
              aria-label="Leave preview"
              className="grid size-12 shrink-0 place-items-center rounded-full bg-[#d7463f] text-white shadow-md ring-1 ring-[#e25a53]/30 transition duration-150 hover:-translate-y-0.5 hover:bg-[#bd3530] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d7463f]"
              title="Leave preview"
              to="/"
            >
              <span
                aria-hidden="true"
                className="material-icons"
                style={{ fontSize: "20px" }}
              >
                logout
              </span>
            </Link>
          </div>

          <div className="my-6 h-px bg-[#edf0e8]" />

          <div className="mb-3 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
              Invite others
            </span>
            <span className="grid size-7 place-items-center rounded-full bg-[#edf4ea] text-brand">
              <span
                aria-hidden="true"
                className="material-icons"
                style={{ fontSize: "14px" }}
              >
                ios_share
              </span>
            </span>
          </div>

          <div className="mb-2.5 flex items-center gap-2">
            <div className="min-w-0 flex-1 rounded-xl border border-[#e5e9df] bg-[#f9fbf7] px-3.5 py-2.5">
              <span className="block text-[9px] font-bold uppercase tracking-[0.12em] text-slate-400">
                Meeting code
              </span>
              <span className="mt-0.5 block truncate font-mono text-sm font-bold tracking-[0.08em] text-ink">
                {displayRoomId}
              </span>
            </div>
            <button
              aria-label="Copy meeting code"
              className="grid size-12 shrink-0 place-items-center rounded-xl border border-[#e5e9df] bg-white text-brand transition hover:-translate-y-0.5 hover:border-brand/35 hover:bg-[#edf4ea]"
              onClick={() =>
                copyText(displayRoomId || "", "Meeting code copied")
              }
              type="button"
            >
              <span
                aria-hidden="true"
                className="material-icons"
                style={{ fontSize: "18px" }}
              >
                content_copy
              </span>
            </button>
          </div>

          <button
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#e5e9df] bg-white text-xs font-bold text-ink transition hover:border-brand/35 hover:bg-[#f7faf5]"
            onClick={() => copyText(meetingLink, "Meeting link copied")}
            type="button"
          >
            <span
              aria-hidden="true"
              className="material-icons"
              style={{ fontSize: "16px" }}
            >
              link
            </span>
            Copy meeting link
          </button>
        </aside>
      </main>
    </div>
  );
}