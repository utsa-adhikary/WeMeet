import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import socket from "../socket/socket.js";

export default function useMeetingRoom(meetingCode, user) {
  const [isCallMode, setIsCallMode] = useState(false);
  const [remoteParticipant, setRemoteParticipant] = useState(null);

  function leaveMeeting() {
    socket.disconnect();
    setIsCallMode(false);
    setRemoteParticipant(null);
  }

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
      leaveMeeting();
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
  }, [user]);

  // Disconnect if the user navigates away during a call
  useEffect(
    () => () => {
      socket.disconnect();
    },
    [],
  );

  function joinMeeting() {
    function join() {
      socket.off("connect_error", fail);
      socket.emit("join-room", { meetingCode, user });
      setIsCallMode(true);
    }
    function fail(error) {
      socket.off("connect", join);
      socket.disconnect();
      toast.error(error.message || "Could not join meeting.");
    }

    if (socket.connected) return join();
    if (socket.active) return; // already connecting
    socket.once("connect", join);
    socket.once("connect_error", fail);
    socket.connect();
  }

  return { isCallMode, remoteParticipant, joinMeeting, leaveMeeting };
}
