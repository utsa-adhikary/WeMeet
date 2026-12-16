import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import toast from "react-hot-toast";
import AuthContext from "./AuthContext.jsx";
import socket from "../socket/socket.js";

const MeetingContext = createContext(null);

export function MeetingProvider({ children }) {
  const { user } = useContext(AuthContext);
  const [meetingCode, setMeetingCode] = useState(null);
  const [isCallMode, setIsCallMode] = useState(false);

  function joinMeeting() {
    socket.emit("join-room", { meetingCode, user });
    console.log(meetingCode, user);

    setIsCallMode(true);
  }

  function leaveMeeting() {
    socket.emit("leave-room", { meetingCode, user });
    setIsCallMode(false);
  }

  const value = useMemo(
    () => ({
      meetingCode,
      setMeetingCode,
      isCallMode,
      joinMeeting,
      leaveMeeting,
    }),
    [meetingCode, setMeetingCode, isCallMode, joinMeeting, leaveMeeting],
  );

  return (
    <MeetingContext.Provider value={value}>{children}</MeetingContext.Provider>
  );
}

export function useMeeting() {
  const context = useContext(MeetingContext);
  if (!context) {
    throw new Error("useMeeting must be used inside a MeetingProvider");
  }
  return context;
}
