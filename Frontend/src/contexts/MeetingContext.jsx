import React, { createContext, useContext, useState, useCallback } from "react";
import { fetchApi } from "../utils/fetchApi.js";

const MeetingContext = createContext(null);

export function MeetingProvider({ children }) {
  // Meeting information
  const [meetingId, setMeetingId] = useState(null);
  const [meetingCode, setMeetingCode] = useState(null);

  // Participant information
  const [localParticipant, setLocalParticipant] = useState(null);
  const [participants, setParticipants] = useState([]);

  // Meeting status
  const [isJoined, setIsJoined] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);

  // Error handling
  const [meetingError, setMeetingError] = useState("");

  // Create a meeting
  const createMeeting = useCallback(async () => {
    setIsConnecting(true);
    setMeetingError("");

    try {
      const response = await fetchApi("/api/meeting/create", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create meeting");
      }

      setMeetingId(data.meetingId || data.roomId);
      setMeetingCode(data.meetingCode || data.roomId);

      return data;
    } catch (error) {
      setMeetingError(error.message);
      throw error;
    } finally {
      setIsConnecting(false);
    }
  }, []);

  // Join an existing meeting
  const joinMeeting = useCallback(async ({ code, name, participantId }) => {
    setIsConnecting(true);
    setMeetingError("");

    try {
      const response = await fetchApi(
        `/api/meeting/id/${encodeURIComponent(code)}`,
        { method: "POST" },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Invalid meeting code");
      }

      // Store meeting information
      setMeetingId(data.meetingId || data.roomId);
      setMeetingCode(data.meetingCode || data.roomId || code);

      // Store current user information
      setLocalParticipant({
        id: participantId || crypto.randomUUID(),
        name,
        isHost: data.isHost || false,
      });

      // User has joined successfully
      setIsJoined(true);

      return data;
    } catch (error) {
      setMeetingError(error.message);
      throw error;
    } finally {
      setIsConnecting(false);
    }
  }, []);

  // Add a remote participant
  const addParticipant = useCallback((participant) => {
    if (!participant?.id) return;

    setParticipants((prev) => {
      const exists = prev.some((p) => p.id === participant.id);

      if (exists) return prev;

      return [...prev, participant];
    });
  }, []);

  // Remove a remote participant
  const removeParticipant = useCallback((participantId) => {
    setParticipants((prev) => prev.filter((p) => p.id !== participantId));
  }, []);

  // Update participant information
  const updateParticipant = useCallback((participantId, updates) => {
    setParticipants((prev) =>
      prev.map((p) => (p.id === participantId ? { ...p, ...updates } : p)),
    );
  }, []);

  // Leave the meeting
  const leaveMeeting = useCallback(() => {
    setMeetingId(null);
    setMeetingCode(null);

    setLocalParticipant(null);
    setParticipants([]);

    setIsJoined(false);
    setIsConnecting(false);

    setMeetingError("");
  }, []);

  const value = {
    // State
    meetingId,
    meetingCode,
    localParticipant,
    participants,
    isJoined,
    isConnecting,
    meetingError,

    // Functions
    createMeeting,
    joinMeeting,
    leaveMeeting,
    addParticipant,
    removeParticipant,
    updateParticipant,
  };

  return (
    <MeetingContext.Provider value={value}>{children}</MeetingContext.Provider>
  );
}

// Custom hook
export function useMeeting() {
  const context = useContext(MeetingContext);

  if (!context) {
    throw new Error("useMeeting must be used inside MeetingProvider");
  }

  return context;
}
