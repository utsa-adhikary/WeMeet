import { useContext, useEffect } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import AuthContext from "../contexts/AuthContext.jsx";
import Header from "../components/Header.jsx";
import { useMedia } from "../contexts/MediaContext.jsx";
import getInitials from "../utils/getInitials.js";
import CallHeader from "../components/CallHeader.jsx";
import JoinPanel from "../components/JoinPanel.jsx";
import LobbyPreview from "../components/LobbyPreview.jsx";
import CallStage from "../components/CallStage.jsx";
import useMeetingRoom from "../hooks/useMeetingRoom.js";
import useWebRTC from "../hooks/useWebRTC.js";

export default function MeetingPage({ meeting }) {
  const { roomId } = useParams();
  const { user } = useContext(AuthContext);
  const { mediaError } = useMedia();
  const name = user?.userName?.trim() || "You";
  const meetingCode = meeting?.roomId || roomId;

  const { isCallMode, remoteParticipant, joinMeeting, leaveMeeting } =
    useMeetingRoom(meetingCode, user);

  useEffect(() => {
    if (mediaError) toast.error(mediaError);
  }, [mediaError]);

  const { remoteStream } = useWebRTC({
    isCallMode,
    remoteParticipant,
    currentUserId: user?.userId,
  });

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
        {isCallMode ? (
          <section
            aria-label="Meeting participants"
            className="flex h-full min-h-0 w-full flex-col"
          >
            <CallStage
              user={user}
              remoteParticipant={remoteParticipant}
              remoteStream={remoteStream}
              leaveMeeting={leaveMeeting}
            />
          </section>
        ) : (
          <>
            <section
              aria-labelledby="meeting-preview-title"
              className="min-w-0"
            >
              <LobbyPreview user={user} />
            </section>

            <JoinPanel
              name={name}
              meetingCode={meetingCode}
              meetingLink={meetingLink}
              joinMeeting={joinMeeting}
              initials={initials}
            />
          </>
        )}
      </main>
    </div>
  );
}