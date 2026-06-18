const jwt = require('jsonwebtoken');
const { randomUUID } = require('crypto');
const path = require('path');
const fs = require('fs');
const User = require('../../video/models/User');
const Video = require('../../video/models/Video');
const { upload, uploadToCloudinary } = require('../../video/utils/cloudinaryConfig');
const config = require('../config');
const { createJob, getJobForUser, listJobsForUser } = require('../services/jobService');
const { enqueueJob } = require('../services/queueService');
const { logJobEvent } = require('../utils/consoleLogger');

const signToken = (user) => jwt.sign(
  { sub: user._id.toString(), email: user.email },
  config.jwtSecret,
  { expiresIn: config.jwtExpiresIn },
);

const handleLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user || user.password !== password) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    return res.status(200).json({
      message: 'Login successful',
      token: signToken(user),
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Communication login error:', error);
    return res.status(500).json({ message: 'Login failed' });
  }
};

const handleSignup = async (req, res) => {
  try {
    const { firstName, lastName, email, password, dob, gender } = req.body;
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = await User.create({
      firstName,
      lastName,
      email,
      password,
      dob,
      gender,
    });

    return res.status(201).json({
      message: 'User created',
      token: signToken(user),
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Communication signup error:', error);
    return res.status(500).json({ message: 'Signup failed' });
  }
};

const storeUploadedVideo = async (req) => {
  const filePath = req.file.path;
  const { duration } = req.body;

  try {
    const result = await uploadToCloudinary(filePath);
    return {
      videoRef: result.secure_url,
      duration: duration || result.duration,
      cloudinaryPublicId: result.public_id,
    };
  } catch (error) {
    if (error.code !== 'CLOUDINARY_NOT_CONFIGURED') {
      const filename = path.basename(filePath);
      const localPath = path.join(path.dirname(filePath), filename);
      if (fs.existsSync(localPath)) {
        console.warn('[jobs] Cloudinary upload failed, using local file fallback:', error.message);
        return {
          videoRef: `${config.managerPublicUrl}/uploads/${filename}`,
          duration: duration || 0,
          cloudinaryPublicId: null,
        };
      }
      throw error;
    }

    const filename = path.basename(filePath);
    const videoRef = `${config.managerPublicUrl}/uploads/${filename}`;
    return {
      videoRef,
      duration: duration || 0,
      cloudinaryPublicId: null,
    };
  }
};

const handleCreateJob = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Video file is required' });
    }

    const jobId = randomUUID();
    const stored = await storeUploadedVideo(req);

    const video = await Video.create({
      userId: req.user.id,
      cloudinaryUrl: stored.videoRef,
      cloudinaryPublicId: stored.cloudinaryPublicId,
      duration: stored.duration,
      status: 'success',
      serverNotification: 'Stored for processing job',
    });

    await createJob({
      jobId,
      userId: req.user.id,
      videoRef: stored.videoRef,
      videoId: video._id,
    });

    await enqueueJob(jobId);

    void logJobEvent('VIDEO UPLOADED — job created', {
      userId: req.user.id,
      jobId,
      status: 'queued',
      extra: {
        'Video ref': stored.videoRef,
      },
    });

    return res.status(201).json({
      jobId,
      status: 'queued',
      videoRef: stored.videoRef,
      message: 'Video received. Processing started.',
    });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    console.error('Create job error:', error);
    return res.status(500).json({ message: error.message || 'Failed to create job' });
  }
};

const handleGetJob = async (req, res) => {
  try {
    const job = await getJobForUser(req.params.jobId, req.user.id);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    return res.json(job);
  } catch (error) {
    console.error('Get job error:', error);
    return res.status(500).json({ message: 'Failed to fetch job' });
  }
};

const handleListJobs = async (req, res) => {
  try {
    const jobs = await listJobsForUser(req.user.id);
    return res.json({ jobs });
  } catch (error) {
    console.error('List jobs error:', error);
    return res.status(500).json({ message: 'Failed to list jobs' });
  }
};

const handleStreamJobVideo = async (req, res) => {
  try {
    const job = await getJobForUser(req.params.jobId, req.user.id);
    if (!job?.videoRef) {
      return res.status(404).json({ message: 'Video not found' });
    }

    const { videoRef } = job;

    if (videoRef.includes('res.cloudinary.com')) {
      const playableUrl = videoRef.includes('/video/upload/')
        ? videoRef.replace('/video/upload/', '/video/upload/f_auto,q_auto/')
        : videoRef;
      return res.redirect(playableUrl);
    }

    const uploadsPrefix = '/uploads/';
    const uploadsIndex = videoRef.indexOf(uploadsPrefix);
    if (uploadsIndex === -1) {
      return res.redirect(videoRef);
    }

    const filename = path.basename(videoRef.slice(uploadsIndex + uploadsPrefix.length));
    const filePath = path.join(__dirname, '..', '..', 'uploads', filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'Video file is no longer available on the server' });
    }

    res.type(path.extname(filePath) === '.webm' ? 'video/webm' : 'video/mp4');
    return res.sendFile(filePath);
  } catch (error) {
    console.error('Stream job video error:', error);
    return res.status(500).json({ message: 'Failed to stream video' });
  }
};

module.exports = {
  upload,
  handleLogin,
  handleSignup,
  handleCreateJob,
  handleGetJob,
  handleListJobs,
  handleStreamJobVideo,
};
