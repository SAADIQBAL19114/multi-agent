const { completeJob, failJob, getJobByJobId } = require('../services/jobService');
const { logJobEvent } = require('../utils/consoleLogger');

const handleCompleteJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { status, result, error } = req.body;

    const job = await getJobByJobId(jobId);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }

    if (status === 'failed') {
      await failJob(jobId, error || 'Processing failed');
      void logJobEvent('PROCESSING FAILED — saved for user', {
        userId: job.userId,
        jobId,
        status: 'failed',
        extra: { Error: error || 'Processing failed' },
      });
      return res.json({ message: 'Job marked as failed' });
    }

    const resultText = typeof result === 'string' ? result : result?.text;
    await completeJob(jobId, result);

    void logJobEvent('RESULT RECEIVED — delivering to correct user', {
      userId: job.userId,
      jobId,
      status: 'completed',
      resultText,
      extra: { 'Delivery': 'WebSocket + REST for this user only' },
    });

    return res.json({ message: 'Job completed' });
  } catch (err) {
    console.error('Complete job callback error:', err);
    return res.status(500).json({ message: 'Failed to update job' });
  }
};

module.exports = {
  handleCompleteJob,
};
