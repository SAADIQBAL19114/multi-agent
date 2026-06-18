import React from "react";
import {
  getStepIndex,
  JOB_STEPS,
  STATUS_HEADLINES,
} from "@/lib/jobStatusUtils";

const VideoProgressSection = ({
  activeJob,
  wsConnected = false,
  hasToken = false,
  onClearActive,
}) => {
  const currentStatus = activeJob?.status || "idle";
  const isActive = Boolean(activeJob?.jobId);
  const isFailed = currentStatus === "failed";
  const isFullyComplete = currentStatus === "completed";
  const isUploading = currentStatus === "uploading";
  const activeStepIndex = isActive ? getStepIndex(currentStatus) : -1;
  const headline = STATUS_HEADLINES[isFailed ? "failed" : currentStatus] || STATUS_HEADLINES.idle;

  const getBarPercent = () => {
    if (!isActive) return 0;
    if (isFullyComplete) return 100;

    const uploadPercent = activeJob.uploadProgress ?? 0;
    const stillUploading = isUploading && uploadPercent < 100;

    if (stillUploading) return uploadPercent;

    // Upload bytes are done — show processing pipeline from 0% upward
    const postUploadIndex = Math.max(0, activeStepIndex - 1);
    const postUploadSteps = JOB_STEPS.length - 1;
    return Math.round((postUploadIndex / postUploadSteps) * 100);
  };

  const getBarLabel = () => {
    if (isUploading && (activeJob.uploadProgress ?? 0) < 100) {
      return `${activeJob.uploadProgress ?? 0}%`;
    }
    return `${barPercent}%`;
  };

  const barPercent = getBarPercent();

  if (!hasToken) {
    return (
      <section className="video-progress-section warning fade-in">
        <p>Your session has expired. Please log out and sign in again to continue.</p>
      </section>
    );
  }

  if (!isActive) {
    return null;
  }

  return (
    <section className="video-progress-section fade-in" aria-label="Video progress">
      <div className="video-progress-header">
        <div>
          <p className="video-progress-eyebrow">Current upload</p>
          <h2 className={`video-progress-title tone-${headline.tone}`}>{headline.title}</h2>
          <p className="video-progress-subtitle">{headline.subtitle}</p>
        </div>
        <span className={`video-progress-live ${wsConnected ? "on" : "off"}`}>
          <span className="video-progress-live-dot" aria-hidden="true" />
          {wsConnected ? "Live updates" : "Reconnecting…"}
        </span>
      </div>

      <div className="video-progress-bar-wrap">
        <div className="video-progress-bar">
          <div
            className={`video-progress-bar-fill tone-${headline.tone}`}
            style={{ width: `${barPercent}%` }}
          />
        </div>
        <span className="video-progress-percent">
          {getBarLabel()}
        </span>
      </div>

      <ol className="video-progress-steps">
        {JOB_STEPS.map((step, index) => {
          const isDone = !isFailed && (isFullyComplete || index < activeStepIndex);
          const isCurrent = !isFailed && !isFullyComplete && index === activeStepIndex;
          const stepClass = [
            "video-progress-step",
            isDone ? "done" : "",
            isCurrent ? "current" : "",
          ].filter(Boolean).join(" ");

          return (
            <li key={step.key} className={stepClass}>
              <div className="video-progress-step-marker" aria-hidden="true">
                {isDone ? "✓" : index + 1}
              </div>
              <div className="video-progress-step-copy">
                <strong>{step.label}</strong>
                <span>{step.description}</span>
              </div>
            </li>
          );
        })}
      </ol>

      {isFailed && (
        <div className="video-progress-error">
          <strong>We couldn&apos;t finish this video</strong>
          <p>{activeJob.error || "Please try again in a moment."}</p>
        </div>
      )}

      {activeJob?.result?.text && (
        <div className="video-progress-result">
          <p className="video-progress-result-label">Latest result</p>
          <p className="video-progress-result-text">{activeJob.result.text}</p>
        </div>
      )}

      {(currentStatus === "completed" || currentStatus === "failed") && (
        <button type="button" className="video-progress-dismiss" onClick={onClearActive}>
          Start fresh
        </button>
      )}
    </section>
  );
};

export default VideoProgressSection;
