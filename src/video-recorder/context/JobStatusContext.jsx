import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { getAuthToken } from "@/lib/communicationApi";
import { loadRecentJobs, subscribeToCommunication } from "@/lib/jobStatusUtils";

const JobStatusContext = createContext(null);

export const JobStatusProvider = ({ user, children }) => {
  const [activeJob, setActiveJob] = useState(null);
  const [recentJobs, setRecentJobs] = useState([]);
  const [wsConnected, setWsConnected] = useState(false);
  const currentUserId = user?.id ? String(user.id) : null;

  const refreshRecentJobs = useCallback(async () => {
    if (!currentUserId || !getAuthToken()) {
      setRecentJobs([]);
      return;
    }
    const jobs = await loadRecentJobs();
    setRecentJobs(jobs);
  }, [currentUserId]);

  const mergeJobUpdate = useCallback((jobUpdate) => {
    setRecentJobs((prev) => {
      const others = prev.filter((job) => job.jobId !== jobUpdate.jobId);
      return [jobUpdate, ...others].slice(0, 12);
    });

    setActiveJob((prev) => {
      if (!prev?.jobId) return prev;
      // Ignore unrelated updates while waiting for upload or for a different job
      if (prev.jobId === "pending") return prev;
      if (prev.jobId !== jobUpdate.jobId) return prev;

      return {
        ...prev,
        ...jobUpdate,
        uploadProgress: prev.status === "uploading" ? (prev.uploadProgress ?? 0) : prev.uploadProgress,
      };
    });
  }, []);

  const startUploadJob = useCallback(() => {
    setActiveJob({
      jobId: "pending",
      status: "uploading",
      uploadProgress: 0,
      result: null,
      error: null,
      updatedAt: new Date().toISOString(),
    });
  }, []);

  const updateUploadProgress = useCallback((percent) => {
    setActiveJob((prev) => {
      const clamped = Math.min(Math.max(percent, 0), 100);
      const uploadFinished = clamped >= 100;

      return {
        ...prev,
        status: uploadFinished ? "stored" : "uploading",
        uploadProgress: uploadFinished ? 0 : clamped,
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const setJobFromUpload = useCallback((uploadResult) => {
    setActiveJob({
      jobId: uploadResult.jobId,
      status: uploadResult.status || "queued",
      videoRef: uploadResult.videoRef || null,
      uploadProgress: 0,
      result: null,
      error: null,
      updatedAt: new Date().toISOString(),
    });
  }, []);

  const setJobFailed = useCallback((errorMessage) => {
    setActiveJob((prev) => ({
      ...prev,
      jobId: prev?.jobId || "failed",
      status: "failed",
      error: errorMessage,
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const clearActiveJob = useCallback(() => setActiveJob(null), []);

  const resetJobStatus = useCallback(() => {
    setActiveJob(null);
    setRecentJobs([]);
    setWsConnected(false);
  }, []);

  useEffect(() => {
    if (!currentUserId || !getAuthToken()) {
      resetJobStatus();
      return undefined;
    }

    setRecentJobs([]);
    setActiveJob(null);
    refreshRecentJobs();

    const subscription = subscribeToCommunication({
      onConnectionChange: setWsConnected,
      onJobUpdate: mergeJobUpdate,
      onReconnected: refreshRecentJobs,
    });

    return () => subscription.close();
  }, [currentUserId, mergeJobUpdate, refreshRecentJobs, resetJobStatus]);

  return (
    <JobStatusContext.Provider
      value={{
        activeJob,
        recentJobs,
        wsConnected,
        hasToken: Boolean(getAuthToken()),
        mergeJobUpdate,
        startUploadJob,
        updateUploadProgress,
        setJobFromUpload,
        setJobFailed,
        clearActiveJob,
        resetJobStatus,
        refreshRecentJobs,
      }}
    >
      {children}
    </JobStatusContext.Provider>
  );
};

export const useJobStatus = () => {
  const context = useContext(JobStatusContext);
  if (!context) {
    throw new Error("useJobStatus must be used within JobStatusProvider");
  }
  return context;
};
