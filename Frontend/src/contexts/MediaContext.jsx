import React, {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
  useCallback,
} from "react";

const MediaContext = createContext(null);

export default function MediaProvider({ children }) {
  const [isMicOn, setIsMicOn] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [cameraBusy, setCameraBusy] = useState(false);
  const [micBusy, setMicBusy] = useState(false);
  const [cameraStatus, setCameraStatus] = useState(() =>
    typeof navigator !== "undefined" && !navigator.mediaDevices?.getUserMedia
      ? "Camera unavailable"
      : "Camera off",
  );

  const [videoStream, setVideoStream] = useState(null);
  const [audioStream, setAudioStream] = useState(null);

  const [mediaError, setMediaError] = useState("");

  const videoStreamRef = useRef(null);
  const audioStreamRef = useRef(null);
  const cameraPendingRef = useRef(false);
  const micPendingRef = useRef(false);
  const mountedRef = useRef(true);

  // Start camera
  const startCamera = useCallback(async () => {
    // Ignore repeat clicks so we never open a second, orphaned stream
    if (cameraPendingRef.current || videoStreamRef.current) return;
    cameraPendingRef.current = true;
    setMediaError("");
    setCameraBusy(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
      });

      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      videoStreamRef.current = stream;
      setVideoStream(stream);
      setIsCameraOn(true);
      setCameraStatus("Camera ready");
    } catch {
      if (mountedRef.current) {
        setMediaError(
          "Could not access your camera. Check your browser permissions.",
        );
      }
    } finally {
      cameraPendingRef.current = false;
      if (mountedRef.current) setCameraBusy(false);
    }
  }, []);

  // Start microphone
  const startMic = useCallback(async () => {
    if (micPendingRef.current || audioStreamRef.current) return;
    micPendingRef.current = true;
    setMediaError("");
    setMicBusy(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      audioStreamRef.current = stream;
      setAudioStream(stream);
      setIsMicOn(true);
    } catch {
      if (mountedRef.current) {
        setMediaError(
          "Could not access your microphone. Check your browser permissions.",
        );
      }
    } finally {
      micPendingRef.current = false;
      if (mountedRef.current) setMicBusy(false);
    }
  }, []);

  // Stop camera
  const stopCamera = useCallback(() => {
    videoStreamRef.current?.getTracks().forEach((track) => track.stop());

    videoStreamRef.current = null;
    setVideoStream(null);
    setIsCameraOn(false);
    setCameraStatus("Camera off");
  }, []);

  // Stop microphone
  const stopMic = useCallback(() => {
    audioStreamRef.current?.getTracks().forEach((track) => track.stop());

    audioStreamRef.current = null;
    setAudioStream(null);
    setIsMicOn(false);
  }, []);

  // Toggle microphone
  const toggleMic = useCallback(() => {
    if (isMicOn) {
      stopMic();
    } else {
      startMic();
    }
  }, [isMicOn, startMic, stopMic]);

  // Toggle camera
  const toggleCamera = useCallback(() => {
    if (isCameraOn) {
      stopCamera();
    } else {
      startCamera();
    }
  }, [isCameraOn, startCamera, stopCamera]);

  // Cleanup on provider unmount
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      videoStreamRef.current?.getTracks().forEach((track) => track.stop());

      audioStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const value = {
    videoStream,
    audioStream,

    isMicOn,
    isCameraOn,
    cameraBusy,
    micBusy,
    cameraStatus,

    mediaError,

    startCamera,
    startMic,

    stopCamera,
    stopMic,

    toggleMic,
    toggleCamera,
  };

  return (
    <MediaContext.Provider value={value}>{children}</MediaContext.Provider>
  );
}

export const useMedia = () => {
  const context = useContext(MediaContext);

  if (!context) {
    throw new Error("useMedia must be used inside MediaProvider");
  }

  return context;
};