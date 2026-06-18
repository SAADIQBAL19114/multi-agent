import React from "react";
import { formatFriendlyTime, formatStatusLabel } from "@/lib/jobStatusUtils";
import JobVideoPlayer from "./JobVideoPlayer";

const PreviousVideosSection = ({ jobs = [], activeJob }) => {
  const inProgressStatuses = new Set(["uploading", "stored", "queued", "processing"]);
  const activeJobId = activeJob?.jobId;
  const isActiveInProgress = activeJobId
    && activeJobId !== "pending"
    && inProgressStatuses.has(activeJob.status);

  const historyJobs = jobs.filter((job) => {
    if (!job.jobId) return false;
    if (isActiveInProgress && job.jobId === activeJobId) return false;
    return true;
  });

  const visibleJobs = [...historyJobs];
  const isActiveFinished = activeJob?.jobId
    && activeJob.jobId !== "pending"
    && (activeJob.status === "completed" || activeJob.status === "failed");

  if (isActiveFinished && !visibleJobs.some((job) => job.jobId === activeJob.jobId)) {
    visibleJobs.unshift(activeJob);
  }

  if (visibleJobs.length === 0) {
    return (
      <section className="previous-videos-section empty fade-in" aria-label="Your previous videos">
        <div className="previous-videos-header">
          <h2>Your videos</h2>
          <p>Record or upload a video and your analysis history will appear here.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="previous-videos-section fade-in" aria-label="Your previous videos">
      <div className="previous-videos-header">
        <div>
          <h2>Your videos</h2>
          <p>Replay recordings and review your latest analysis results.</p>
        </div>
        <span className="previous-videos-count">{visibleJobs.length}</span>
      </div>

      <ul className="previous-videos-grid">
        {visibleJobs.map((job) => (
          <li key={job.jobId} className={`previous-video-card status-${job.status}`}>
            <div className="previous-video-media">
              <JobVideoPlayer job={job} variant="card" />
            </div>

            <div className="previous-video-body">
              <div className="previous-video-meta">
                <span className={`previous-video-badge status-${job.status}`}>
                  {formatStatusLabel(job.status)}
                </span>
                <time>{formatFriendlyTime(job.updatedAt || job.createdAt)}</time>
              </div>

              {job.result?.text ? (
                <p className="previous-video-result">{job.result.text}</p>
              ) : (
                <p className="previous-video-result muted">Analysis in progress…</p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default PreviousVideosSection;
