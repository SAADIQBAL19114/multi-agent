import React, { useMemo, useState } from "react";
import { resolveJobVideoSrc, resolveVideoRef } from "@/lib/jobStatusUtils";

const JobVideoPlayer = ({ job, compact = false, variant = "panel" }) => {
  const [failed, setFailed] = useState(false);
  const [useDirectUrl, setUseDirectUrl] = useState(false);

  const streamSrc = useMemo(() => resolveJobVideoSrc(job), [job]);
  const directSrc = useMemo(() => resolveVideoRef(job?.videoRef), [job?.videoRef]);
  const src = useDirectUrl ? directSrc : streamSrc;

  const wrapClass = [
    variant === "card" ? "job-video-wrap card" : "status-panel-video-wrap",
    compact ? "compact" : "",
  ].filter(Boolean).join(" ");

  const videoClass = variant === "card" ? "job-video card" : "status-panel-video";

  if (!job?.jobId && !job?.videoRef) {
    return null;
  }

  if (failed || !src) {
    return (
      <p className={variant === "card" ? "job-video-unavailable" : "status-panel-video-unavailable"}>
        Video unavailable. Upload a new recording to watch it here.
      </p>
    );
  }

  return (
    <div className={wrapClass}>
      <video
        key={src}
        className={videoClass}
        controls
        playsInline
        preload="metadata"
        src={src}
        onError={() => {
          if (!useDirectUrl && directSrc && directSrc !== streamSrc) {
            setUseDirectUrl(true);
            return;
          }
          setFailed(true);
        }}
      >
        Your browser does not support video playback.
      </video>
    </div>
  );
};

export default JobVideoPlayer;
