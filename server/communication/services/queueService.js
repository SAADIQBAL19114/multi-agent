const { Queue, Worker } = require('bullmq');
const IORedis = require('ioredis');
const config = require('../config');
const { setJobStatus, completeJob, failJob } = require('./jobService');
const { dispatchToProcessingServer } = require('./processingClient');
const { logJobEvent } = require('../utils/consoleLogger');

const QUEUE_NAME = 'video-processing-jobs';

let queue;
let worker;
let connection;

const getCallbackUrl = (jobId) => `${config.managerPublicUrl}/api/internal/jobs/${jobId}/complete`;

const processJob = async (jobId) => {
  const { getJobByJobId } = require('./jobService');
  const job = await getJobByJobId(jobId);

  if (!job) {
    throw new Error(`Job not found: ${jobId}`);
  }

  void logJobEvent('SENDING TO PROCESSING SERVER', {
    userId: job.userId,
    jobId,
    status: 'processing',
    extra: {
      'Video ref': job.videoRef,
      'Callback': getCallbackUrl(jobId),
    },
  });

  await setJobStatus(jobId, 'processing');

  const callbackUrl = getCallbackUrl(jobId);
  const response = await dispatchToProcessingServer({
    jobId,
    videoRef: job.videoRef,
    callbackUrl,
  });

  if (response?.status === 'completed' && response?.result) {
    await completeJob(jobId, response.result);
    return;
  }

  if (response?.mode === 'async') {
    return;
  }
};

const initQueue = async () => {
  if (!config.useQueue) {
    console.log('[queue] Redis queue disabled. Jobs will be processed in-process.');
    return null;
  }

  try {
    connection = new IORedis(config.redisUrl, {
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      lazyConnect: true,
      retryStrategy: () => null,
    });

    connection.on('error', () => {});

    await connection.connect();
    await connection.ping();

    queue = new Queue(QUEUE_NAME, { connection });

    worker = new Worker(
      QUEUE_NAME,
      async (bullJob) => {
        await processJob(bullJob.data.jobId);
      },
      { connection },
    );

    worker.on('failed', async (bullJob, error) => {
      if (!bullJob?.data?.jobId) return;
      await failJob(bullJob.data.jobId, error.message);
    });

    console.log('✅ Redis queue worker started');
    return queue;
  } catch (error) {
    console.warn('[queue] Could not start Redis queue:', error.message);
    console.warn('[queue] Falling back to in-process processing.');
    return null;
  }
};

const enqueueJob = async (jobId) => {
  const { getJobByJobId } = require('./jobService');
  const job = await getJobByJobId(jobId);

  await setJobStatus(jobId, 'queued');

  if (job) {
    void logJobEvent('JOB QUEUED — waiting for processing', {
      userId: job.userId,
      jobId,
      status: 'queued',
    });
  }

  if (queue) {
    await queue.add('process-video', { jobId }, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: true,
      removeOnFail: false,
    });
    return;
  }

  setImmediate(async () => {
    try {
      await processJob(jobId);
    } catch (error) {
      await failJob(jobId, error.message);
    }
  });
};

const closeQueue = async () => {
  if (worker) await worker.close();
  if (queue) await queue.close();
  if (connection) await connection.quit();
};

module.exports = {
  initQueue,
  enqueueJob,
  closeQueue,
};
