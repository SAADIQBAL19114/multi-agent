const mongoose = require('mongoose');
const { Job } = require('../models/Job');
const { broadcastJobUpdate } = require('./websocketService');
const { logJobEvent } = require('../utils/consoleLogger');

const toObjectId = (userId) => {
  if (!userId || !mongoose.Types.ObjectId.isValid(String(userId))) {
    return null;
  }
  return new mongoose.Types.ObjectId(String(userId));
};

const toPublicJob = (job) => ({
  jobId: job.jobId,
  status: job.status,
  videoRef: job.videoRef,
  result: job.result?.text ? { text: job.result.text } : job.result || null,
  error: job.error || null,
  createdAt: job.createdAt,
  updatedAt: job.updatedAt,
});

const createJob = async ({ jobId, userId, videoRef, videoId }) => {
  const job = await Job.create({
    jobId,
    userId,
    videoRef,
    videoId,
    status: 'stored',
  });

  return job;
};

const setJobStatus = async (jobId, status, extra = {}) => {
  const update = {
    status,
    updatedAt: new Date(),
    ...extra,
  };

  const job = await Job.findOneAndUpdate({ jobId }, update, { new: true });
  if (!job) {
    throw new Error(`Job not found: ${jobId}`);
  }

  const delivered = broadcastJobUpdate(job.userId.toString(), toPublicJob(job));

  if (status === 'completed' && extra.result?.text) {
    void logJobEvent('PUSHED TO USER — real-time update sent', {
      userId: job.userId,
      jobId,
      status,
      resultText: extra.result.text,
      extra: {
        'WebSocket clients': delivered ? 'connected' : 'none (user can still poll REST)',
      },
    });
  }

  return job;
};

const completeJob = async (jobId, resultPayload) => {
  const text = typeof resultPayload === 'string'
    ? resultPayload
    : resultPayload?.text || resultPayload?.result?.text || JSON.stringify(resultPayload);

  return setJobStatus(jobId, 'completed', {
    result: { text, raw: resultPayload },
    error: null,
  });
};

const failJob = async (jobId, errorMessage) => setJobStatus(jobId, 'failed', {
  error: errorMessage,
});

const getJobForUser = async (jobId, userId) => {
  const ownerId = toObjectId(userId);
  if (!ownerId) return null;

  const job = await Job.findOne({ jobId, userId: ownerId });
  return job ? toPublicJob(job) : null;
};

const listJobsForUser = async (userId) => {
  const ownerId = toObjectId(userId);
  if (!ownerId) return [];

  const jobs = await Job.find({ userId: ownerId }).sort({ createdAt: -1 }).limit(50);
  return jobs.map(toPublicJob);
};

const getJobByJobId = async (jobId) => Job.findOne({ jobId });

module.exports = {
  createJob,
  setJobStatus,
  completeJob,
  failJob,
  getJobForUser,
  listJobsForUser,
  getJobByJobId,
  toPublicJob,
};
