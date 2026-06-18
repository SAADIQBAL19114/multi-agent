import React, { useEffect, useState } from "react";
import localforage from "localforage";
import { useNavigate } from "react-router-dom";

const PendingVideosPage = ({ showToast, fetchVideos, onLogout, uploadAndProcessVideo }) => {
    const [pendingVideos, setPendingVideos] = useState([]);
    const [uploadingId, setUploadingId] = useState(null);
    const navigate = useNavigate();

    // Get the logged-in user from localStorage
    const user = JSON.parse(localStorage.getItem("user"));
    const loadPending = async () => {
        const keys = await localforage.keys();
        const videos = [];

        for (let key of keys) {
            const data = await localforage.getItem(key);

            // ONLY push the video if it belongs to the current user
            if (data && data.userId === user?.id) {
                videos.push({ id: key, ...data });
            }
        }
        setPendingVideos(videos);
    };

    useEffect(() => {
        // If no user is logged in.
        if (!user) {
            navigate("/video-recorder");
            return;
        }
        loadPending();
    }, []);

    const handleRetry = async (videoData) => {
        setUploadingId(videoData.id);
        try {
            await uploadAndProcessVideo({
                blob: videoData.blob,
                duration: videoData.duration,
                videoId: videoData.id,
            });

            fetchVideos();
            loadPending();
        } catch (err) {
            showToast(err.message || "Upload failed again. Check connection.");
        } finally {
            setUploadingId(null);
        }
    };

    const handleDiscard = async (id) => {
        await localforage.removeItem(id);
        loadPending();
        showToast("Recording discarded.");
    };

    return (
        <div className="videos-page">
            {/* User Profile & Logout - UPDATED WITH CSS CLASSES */}
            {user && (
                <div className="user-profile-section" style={{ position: 'fixed' }}>
                    <span className="user-name">
                        👤 {user.firstName} {user.lastName || ""}
                    </span>
                    <button
                        className="logout-btn"
                        onClick={onLogout}
                    >
                        Logout
                    </button>
                </div>
            )}


            <h1 className="page-title glow">Pending Files</h1>

            {/* Back Button - UPDATED WITH CSS CLASS */}
            <button
                className="top-back-btn"
                style={{ position: 'fixed' }}
                onClick={() => navigate("/video-recorder")}
            >
                Back
            </button>

            {pendingVideos.length === 0 ? (
                <p className="empty-text fade-in">No Pending uploads available.</p>
            ) : (
                <div className="videos-grid fade-in">
                    {pendingVideos.map((v) => (
                        <div key={v.id} className="video-card slide-up">

                            {/* Video Preview */}
                            {v.blob && (
                                <video
                                    controls
                                    className="video-thumb"
                                    src={window.URL.createObjectURL(v.blob)}
                                    style={{ width: "100%", height: "200px", objectFit: "cover", backgroundColor: "#000" }}
                                />
                            )}

                            <div style={{ padding: '20px', textAlign: 'left' }}>
                                <p><strong>Captured:</strong> {new Date(v.timestamp).toLocaleString()}</p>
                                <p><strong>Duration:</strong> {v.duration}s</p>
                                <div style={{ display: 'flex', gap: '10px', marginTop: '15px', flexWrap: 'wrap' }}>
                                    <button
                                        className="btn btn-start"
                                        onClick={() => handleRetry(v)}
                                        disabled={uploadingId === v.id}
                                    >
                                        {uploadingId === v.id ? "Uploading..." : "Retry Upload"}
                                    </button>
                                    <button
                                        className="btn no"
                                        onClick={() => handleDiscard(v.id)}
                                        style={{ backgroundColor: '#ff4444' }}
                                    >
                                        Discard
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default PendingVideosPage;
