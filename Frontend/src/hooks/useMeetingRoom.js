import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import socket from "../socket/socket.js";

export default function useMeetingRoom(meetingCode, user) {
  const [isCallMode, setIsCallMode] = useState(false);
  const [remoteParticipant, setRemoteParticipant] = useState(null);
  const [isJoining, setIsJoining] = useState(false);

  // Connect once when mounted; disconnect when unmounted (page/route exit)
  useEffect(() => {
    function handleConnectError(error) {
      toast.error(error.message || "Socket connection failed.");
    }

    socket.on("connect_error", handleConnectError);

    if (!socket.connected && !socket.active) {
      socket.connect();
    }

    return () => {
      socket.off("connect_error", handleConnectError);
      socket.disconnect();
    };
  }, []);

  // Room participant events
  useEffect(() => {
    function handleExisting(data) {
      setRemoteParticipant(data.find((p) => p.userId !== user?.userId) || null);
    }

    function handleJoined(data) {
      if (data.userId === user?.userId) return;
      setRemoteParticipant((prev) =>
        !prev || prev.userId === data.userId ? data : prev,
      );
    }

    function handleLeft(data) {
      setRemoteParticipant((prev) =>
        prev?.userId === data.userId ? null : prev,
      );
    }

    function handleRoomFull() {
      toast.error("This call already has two people.", { id: "room-full" });
    }

    socket.on("existing-participants", handleExisting);
    socket.on("user-joined", handleJoined);
    socket.on("user-left", handleLeft);
    socket.on("room-full", handleRoomFull);

    return () => {
      socket.off("existing-participants", handleExisting);
      socket.off("user-joined", handleJoined);
      socket.off("user-left", handleLeft);
      socket.off("room-full", handleRoomFull);
    };
  }, [user, meetingCode]);

  // Disconnect if the user navigates away during a call
  useEffect(
    () => () => {
      socket.disconnect();
    },
    [],
  );

  function joinMeeting() {
    if (!meetingCode || isJoining || isCallMode) return;

    function emitJoin() {
      setIsJoining(true);
      socket.emit("join-room", { meetingCode, user }, (res) => {
        setIsJoining(false);
        if (!res?.ok) {
          if (res?.reason !== "room-full") {
            toast.error("Could not join meeting.");
          }
          return;
        }
        setIsCallMode(true);
      });
    }

    if (socket.connected) {
      emitJoin();
      return;
    }

    if (!socket.active) {
      socket.connect();
    }
    socket.once("connect", emitJoin);
  }

  function leaveMeeting() {
    if (socket.connected && meetingCode) {
      socket.emit("leave-room", { meetingCode, user });
    }
    setIsCallMode(false);
    setRemoteParticipant(null);
  }

  return { isCallMode, remoteParticipant, joinMeeting, leaveMeeting };
}