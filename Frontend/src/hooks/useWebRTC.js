import { useCallback, useEffect, useRef, useState } from "react";
import socket from "../socket/socket.js";
import { useMedia } from "../contexts/MediaContext.jsx";

const RTC_CONFIG = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

export default function useWebRTC({
  isCallMode,
  remoteParticipant,
  currentUserId,
}) {
  const {
    videoStream,
    audioStream,
    isMicOn,
    isCameraOn,
    toggleMic,
    toggleCamera,
  } = useMedia();

  const [remoteStream, setRemoteStream] = useState(null);

  const pcRef = useRef(null);
  const peerIdRef = useRef(null);
  const videoStreamRef = useRef(videoStream);
  const audioStreamRef = useRef(audioStream);
  const remoteSocketIdRef = useRef(null);
  const pendingCandidatesRef = useRef([]);
  const makingOfferRef = useRef(false);

  useEffect(() => {
    videoStreamRef.current = videoStream;
  }, [videoStream]);

  useEffect(() => {
    audioStreamRef.current = audioStream;
  }, [audioStream]);

  useEffect(() => {
    remoteSocketIdRef.current = remoteParticipant?.socketId || null;
  }, [remoteParticipant]);

  const cleanupPeerConnection = useCallback(() => {
    pendingCandidatesRef.current = [];
    makingOfferRef.current = false;
    peerIdRef.current = null;

    if (pcRef.current) {
      pcRef.current.ontrack = null;
      pcRef.current.onicecandidate = null;
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }

    setRemoteStream(null);
  }, []);

  const flushPendingCandidates = useCallback(async (pc) => {
    while (pendingCandidatesRef.current.length > 0) {
      const candidate = pendingCandidatesRef.current.shift();
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error("Failed to add queued ICE candidate:", err);
      }
    }
  }, []);

  // Put the current mic/camera tracks (or nothing) on the existing senders
  const attachLocalTracks = useCallback(async (pc) => {
    try {
      await Promise.all(
        pc.getTransceivers().map((transceiver) => {
          const stream =
            transceiver.receiver.track.kind === "audio"
              ? audioStreamRef.current
              : videoStreamRef.current;
          transceiver.direction = "sendrecv";
          return transceiver.sender.replaceTrack(
            stream?.getTracks()[0] ?? null,
          );
        }),
      );
    } catch (err) {
      console.error("Failed to attach local tracks:", err);
    }
  }, []);

  // Reuse the connection for the same peer, otherwise make a new one
  const getPeerConnection = useCallback(
    (targetSocketId) => {
      if (pcRef.current && peerIdRef.current === targetSocketId) {
        return pcRef.current;
      }
      cleanupPeerConnection();

      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcRef.current = pc;
      peerIdRef.current = targetSocketId;

      pc.ontrack = ({ track }) => {
        setRemoteStream((prev) => {
          const others = (prev?.getTracks() ?? []).filter(
            (t) => t.id !== track.id,
          );
          return new MediaStream([...others, track]);
        });
      };

      pc.onicecandidate = ({ candidate }) => {
        if (candidate) {
          socket.emit("webrtc-ice-candidate", {
            toSocketId: targetSocketId,
            candidate,
          });
        }
      };

      pc.onconnectionstatechange = () => {
        if (["failed", "closed"].includes(pc.connectionState)) {
          setRemoteStream(null);
        }
      };

      return pc;
    },
    [cleanupPeerConnection],
  );

  const sendOfferToPeer = useCallback(async (pc, targetSocketId) => {
    if (!pc || !targetSocketId || makingOfferRef.current) return;
    makingOfferRef.current = true;

    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      socket.emit("webrtc-offer", {
        toSocketId: targetSocketId,
        offer: pc.localDescription,
      });
    } catch (err) {
      console.error("Error creating/sending WebRTC offer:", err);
    } finally {
      makingOfferRef.current = false;
    }
  }, []);

  // Tear down when leaving call mode
  useEffect(() => {
    if (!isCallMode) {
      cleanupPeerConnection();
    }
  }, [isCallMode, cleanupPeerConnection]);

  // Tear down on unmount
  useEffect(() => {
    return () => {
      cleanupPeerConnection();
    };
  }, [cleanupPeerConnection]);

  // Mic/camera toggled: swap tracks, no renegotiation needed
  useEffect(() => {
    if (pcRef.current) attachLocalTracks(pcRef.current);
  }, [videoStream, audioStream, attachLocalTracks]);

  // Signaling events
  useEffect(() => {
    async function handleOffer({ fromSocketId, offer }) {
      const targetId = fromSocketId || remoteSocketIdRef.current;
      if (!targetId) return;

      remoteSocketIdRef.current = targetId;
      const pc = getPeerConnection(targetId);

      try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        await attachLocalTracks(pc);
        await flushPendingCandidates(pc);

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        socket.emit("webrtc-answer", {
          toSocketId: targetId,
          answer: pc.localDescription,
        });
      } catch (err) {
        console.error("Error handling offer:", err);
      }
    }

    async function handleAnswer({ fromSocketId, answer }) {
      const pc = pcRef.current;
      if (!pc) return;
      if (fromSocketId) remoteSocketIdRef.current = fromSocketId;

      try {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
        await flushPendingCandidates(pc);
      } catch (err) {
        console.error("Error handling answer:", err);
      }
    }

    async function handleIceCandidate({ fromSocketId, candidate }) {
      if (!candidate) return;
      if (fromSocketId) remoteSocketIdRef.current = fromSocketId;

      const pc = pcRef.current;
      if (!pc?.remoteDescription?.type) {
        pendingCandidatesRef.current.push(candidate);
        return;
      }

      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error("Error adding ICE candidate:", err);
      }
    }

    socket.on("webrtc-offer", handleOffer);
    socket.on("webrtc-answer", handleAnswer);
    socket.on("webrtc-ice-candidate", handleIceCandidate);

    return () => {
      socket.off("webrtc-offer", handleOffer);
      socket.off("webrtc-answer", handleAnswer);
      socket.off("webrtc-ice-candidate", handleIceCandidate);
    };
  }, [getPeerConnection, attachLocalTracks, flushPendingCandidates]);

  // Start the call: the user with the smaller ID sends the offer
  useEffect(() => {
    if (!isCallMode || !remoteParticipant?.socketId || !currentUserId) {
      if (!remoteParticipant) {
        cleanupPeerConnection();
      }
      return;
    }

    const shouldCreateOffer =
      String(currentUserId) < String(remoteParticipant.userId);
    if (!shouldCreateOffer) return;

    const pc = getPeerConnection(remoteParticipant.socketId);

    // Always offer both audio and video, even if mic/camera are off
    if (pc.getTransceivers().length === 0) {
      pc.addTransceiver("audio");
      pc.addTransceiver("video");
    }

    attachLocalTracks(pc).then(() => {
      if (pc === pcRef.current && pc.signalingState === "stable") {
        sendOfferToPeer(pc, remoteParticipant.socketId);
      }
    });
  }, [
    isCallMode,
    remoteParticipant,
    currentUserId,
    getPeerConnection,
    attachLocalTracks,
    cleanupPeerConnection,
    sendOfferToPeer,
  ]);

  return {
    videoStream,
    audioStream,
    remoteStream,
    isMicOn,
    isCameraOn,
    toggleMic,
    toggleCamera,
  };
}