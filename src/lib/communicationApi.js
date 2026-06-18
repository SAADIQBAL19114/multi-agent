import axios from "axios";

const TOKEN_KEY = "authToken";

export const getAuthToken = () => localStorage.getItem(TOKEN_KEY);

export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
};

export const clearAuthSession = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem("user");
  localStorage.removeItem("token");
};

export const loginForJobs = async (credentials) => {
  const response = await axios.post("/api/jobs/auth/login", credentials);
  setAuthToken(response.data.token);
  return response.data;
};

export const signupForJobs = async (payload) => {
  const response = await axios.post("/api/jobs/auth/signup", payload);
  setAuthToken(response.data.token);
  return response.data;
};

export const uploadVideoJob = async (blob, { duration = 0, onUploadProgress } = {}) => {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Not authenticated");
  }

  const formData = new FormData();
  formData.append("video", blob, "recording.webm");
  formData.append("duration", duration);

  const response = await axios.post("/api/jobs", formData, {
    headers: { Authorization: `Bearer ${token}` },
    timeout: 1800000,
    onUploadProgress,
  });

  return response.data;
};

export const fetchJob = async (jobId) => {
  const token = getAuthToken();
  const response = await axios.get(`/api/jobs/${jobId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
};

export const fetchUserJobs = async () => {
  const token = getAuthToken();
  const response = await axios.get("/api/jobs", {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data.jobs || [];
};

export const waitForJobCompletion = (jobId, { onStatus, timeoutMs = 120000 } = {}) => {
  const token = getAuthToken();
  if (!token) {
    return Promise.reject(new Error("Not authenticated"));
  }

  return new Promise((resolve, reject) => {
    let finished = false;

    const finish = (handler, value) => {
      if (finished) return;
      finished = true;
      clearTimeout(timeoutId);
      clearInterval(pollId);
      if (socket) socket.close();
      handler(value);
    };

    const handleJobUpdate = (job) => {
      if (job.jobId !== jobId) return;
      if (onStatus) onStatus(job);

      if (job.status === "completed") {
        finish(resolve, job);
      } else if (job.status === "failed") {
        finish(reject, new Error(job.error || "Processing failed"));
      }
    };

    const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${wsProtocol}//${window.location.host}/ws?token=${encodeURIComponent(token)}`;
    let socket;

    try {
      socket = new WebSocket(wsUrl);
      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === "job.update") {
            handleJobUpdate(data);
          }
        } catch (_error) {
          // ignore malformed messages
        }
      };
    } catch (_error) {
      socket = null;
    }

    const pollId = setInterval(async () => {
      try {
        const job = await fetchJob(jobId);
        handleJobUpdate(job);
      } catch (_error) {
        // keep polling until timeout
      }
    }, 2000);

    const timeoutId = setTimeout(() => {
      finish(reject, new Error("Processing timed out"));
    }, timeoutMs);
  });
};
