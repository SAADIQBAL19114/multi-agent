import { fetchUserJobs, getAuthToken } from "@/lib/communicationApi";

export const JOB_STEPS = [
  {
    key: "uploading",
    label: "Sending your video",
    description: "Uploading securely to our servers",
  },
  {
    key: "stored",
    label: "Video saved",
    description: "Your recording is stored safely",
  },
  {
    key: "queued",
    label: "Waiting in line",
    description: "Almost ready to be analysed",
  },
  {
    key: "processing",
    label: "Analysing your video",
    description: "This usually takes a few seconds",
  },
  {
    key: "completed",
    label: "All done",
    description: "Your results are ready",
  },
];

const STEP_ORDER = JOB_STEPS.map((step) => step.key);

export const STATUS_HEADLINES = {
  idle: {
    title: "No active upload",
    subtitle: "Upload a video to begin",
    tone: "neutral",
  },
  uploading: {
    title: "Uploading",
    subtitle: "Please keep this page open",
    tone: "active",
  },
  stored: {
    title: "Video saved",
    subtitle: "Preparing for analysis",
    tone: "active",
  },
  queued: {
    title: "In queue",
    subtitle: "Your turn is coming up",
    tone: "active",
  },
  processing: {
    title: "Analysing",
    subtitle: "This may take a few seconds",
    tone: "active",
  },
  completed: {
    title: "Complete",
    subtitle: "Your result is ready below",
    tone: "success",
  },
  failed: {
    title: "Upload failed",
    subtitle: "Please try again",
    tone: "error",
  },
};

export const formatStatusLabel = (status) => {
  const labels = {
    uploading: "Sending",
    stored: "Saved",
    queued: "In queue",
    processing: "Analysing",
    completed: "Ready",
    failed: "Failed",
  };
  return labels[status] || "Pending";
};

export const getStepIndex = (status) => {
  if (status === "failed") return STEP_ORDER.length;
  if (status === "uploading") return 0;
  const index = STEP_ORDER.indexOf(status);
  return index === -1 ? 0 : index;
};

export const subscribeToCommunication = ({ onJobUpdate, onConnectionChange, onReconnected }) => {
  const token = getAuthToken();
  if (!token) {
    return { close: () => {} };
  }

  let socket = null;
  let reconnectTimer = null;
  let closedIntentionally = false;
  let reconnectAttempt = 0;
  let hasConnectedOnce = false;

  const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";

  const buildWsUrl = () => {
    const currentToken = getAuthToken();
    if (!currentToken) return null;
    return `${wsProtocol}//${window.location.host}/ws?token=${encodeURIComponent(currentToken)}`;
  };

  const scheduleReconnect = () => {
    if (closedIntentionally || !getAuthToken() || reconnectTimer) return;

    const delay = Math.min(1000 * (1.5 ** reconnectAttempt), 5000);
    reconnectAttempt += 1;

    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, delay);
  };

  const connect = () => {
    const wsUrl = buildWsUrl();
    if (!wsUrl || closedIntentionally) return;

    clearTimeout(reconnectTimer);
    reconnectTimer = null;

    try {
      socket = new WebSocket(wsUrl);
    } catch (_error) {
      onConnectionChange?.(false);
      scheduleReconnect();
      return;
    }

    socket.onopen = () => {
      const isReconnect = hasConnectedOnce;
      hasConnectedOnce = true;
      reconnectAttempt = 0;
      onConnectionChange?.(true);
      if (isReconnect) {
        onReconnected?.();
      }
    };

    socket.onclose = () => {
      socket = null;
      onConnectionChange?.(false);
      scheduleReconnect();
    };

    socket.onerror = () => {
      onConnectionChange?.(false);
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === "job.update") {
          onJobUpdate?.(data);
        }
      } catch (_error) {
        // ignore malformed messages
      }
    };
  };

  const handleVisibilityChange = () => {
    if (document.visibilityState !== "visible" || closedIntentionally) return;
    if (!socket || socket.readyState === WebSocket.CLOSED) {
      clearTimeout(reconnectTimer);
      reconnectAttempt = 0;
      connect();
    }
  };

  connect();
  document.addEventListener("visibilitychange", handleVisibilityChange);

  return {
    close: () => {
      closedIntentionally = true;
      clearTimeout(reconnectTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (socket) {
        socket.close();
        socket = null;
      }
    },
  };
};

export const loadRecentJobs = async () => {
  try {
    return await fetchUserJobs();
  } catch (_error) {
    return [];
  }
};

export const formatFriendlyTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();

  if (isToday) {
    return `Today at ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
  }

  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

/** Prefer same-origin / API stream URLs so <video> can play in the browser. */
export const resolveJobVideoSrc = (job) => {
  if (!job?.jobId) return null;

  const token = getAuthToken();
  if (token) {
    return `/api/jobs/${encodeURIComponent(job.jobId)}/video?token=${encodeURIComponent(token)}`;
  }

  return resolveVideoRef(job.videoRef);
};

export const resolveVideoRef = (videoRef) => {
  if (!videoRef) return null;

  if (videoRef.includes("res.cloudinary.com") && videoRef.includes("/video/upload/")) {
    if (videoRef.includes("/video/upload/f_auto")) {
      return videoRef;
    }
    return videoRef.replace("/video/upload/", "/video/upload/f_auto,q_auto/");
  }

  const uploadsMatch = videoRef.match(/\/uploads\/[^?#]+/);
  if (uploadsMatch) {
    return uploadsMatch[0];
  }

  return videoRef;
};
