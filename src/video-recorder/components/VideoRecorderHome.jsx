import React from "react";
import VideoProgressSection from "./VideoProgressSection";
import PreviousVideosSection from "./PreviousVideosSection";

const VideoRecorderHome = ({
  user,
  activeJob,
  recentJobs,
  wsConnected,
  hasToken,
  onClearActive,
  onLoginClick,
  onLogout,
  onOpenCamera,
  onPendingClick,
  onTestUploadClick,
}) => (
  <div className={`recorder-home fade-in${user ? " is-logged-in" : ""}`}>
    <video
      className="background-video"
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      poster="/bg-poster.png"
    >
      <source src="/bg.mp4" type="video/mp4" />
    </video>

    <div className="recorder-home-topbar-row">
      {user ? (
        <div className="recorder-home-topbar recorder-home-topbar-logged-in">
          <span className="recorder-home-user">
            <span className="recorder-home-user-icon" aria-hidden="true">👤</span>
            <span className="recorder-home-user-name">
              {user.firstName} {user.lastName || ""}
            </span>
          </span>
          <button type="button" className="recorder-home-logout" onClick={onLogout}>
            Logout
          </button>
        </div>
      ) : (
        <button type="button" className="btn btn-start recorder-home-login" onClick={onLoginClick}>
          Login / Sign Up
        </button>
      )}
    </div>

    <div className="recorder-home-content">
      <header className="recorder-home-hero">
        <p className="main-quote">
          In every crosswalk, your decisions shape your safety. Learn, predict, act.
        </p>
        <h1 className="main-title glow">Video Recorder</h1>

        <div className="btn-grp slide-up">
          <button type="button" onClick={onOpenCamera} className="btn btn-start">
            Open Camera
          </button>
          <button
            type="button"
            onClick={onPendingClick}
            className="btn btn-fetch recorder-home-btn-outline"
          >
            Pending Videos
          </button>
          <input
            type="file"
            id="test-upload-input"
            style={{ display: "none" }}
            accept="*/*"
            onChange={onTestUploadClick}
          />
          <button
            type="button"
            className="btn btn-fetch recorder-home-btn-muted"
            onClick={() => document.getElementById("test-upload-input")?.click()}
          >
            Upload Files
          </button>
        </div>
      </header>

      {user && (
        <div className="recorder-home-dashboard">
          <VideoProgressSection
            activeJob={activeJob}
            wsConnected={wsConnected}
            hasToken={hasToken}
            onClearActive={onClearActive}
          />
          <PreviousVideosSection jobs={recentJobs} activeJob={activeJob} />
        </div>
      )}
    </div>
  </div>
);

export default VideoRecorderHome;
