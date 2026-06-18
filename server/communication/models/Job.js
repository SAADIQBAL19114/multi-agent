const mongoose = require('mongoose');

const JOB_STATUSES = [
  'uploaded',
  'stored',
  'queued',
  'processing',
  'completed',
  'failed',
];

const jobSchema = new mongoose.Schema({
  jobId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VideoUser',
    required: true,
    index: true,
  },
  videoRef: {
    type: String,
    required: true,
  },
  videoId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Video',
  },
  status: {
    type: String,
    enum: JOB_STATUSES,
    default: 'uploaded',
    index: true,
  },
  result: {
    text: { type: String },
    raw: { type: mongoose.Schema.Types.Mixed },
  },
  error: {
    type: String,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

jobSchema.pre('save', function updateTimestamp(next) {
  this.updatedAt = new Date();
  next();
});

module.exports = {
  Job: mongoose.models.Job || mongoose.model('Job', jobSchema),
  JOB_STATUSES,
};
