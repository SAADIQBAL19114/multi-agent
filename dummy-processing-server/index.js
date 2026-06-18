require('dotenv').config();

const express = require('express');
const cors = require('cors');

const PORT = process.env.PORT || 4000;
const SERVICE_KEY = process.env.PROCESSING_SERVICE_KEY || 'dev-service-key';
const MIN_DELAY_MS = Number(process.env.MIN_DELAY_MS || 3000);
const MAX_DELAY_MS = Number(process.env.MAX_DELAY_MS || 8000);

const app = express();

app.use(cors());
app.use(express.json());

const randomWords = [
  'pedestrian', 'crosswalk', 'intention', 'signal', 'behavior',
  'movement', 'observation', 'analysis', 'pattern', 'response',
];

const randomString = () => {
  const count = 4 + Math.floor(Math.random() * 4);
  const words = Array.from({ length: count }, () => randomWords[Math.floor(Math.random() * randomWords.length)]);
  return `Analysis result: ${words.join(' ')}`;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const logProcessing = (title, lines) => {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(`[Processing Server] ${title}`);
  lines.forEach((line) => console.log(`  ${line}`));
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
};

const authenticateService = (req, res, next) => {
  const key = req.headers['x-service-key'];
  if (!key || key !== SERVICE_KEY) {
    return res.status(403).json({ message: 'Invalid service credentials' });
  }
  return next();
};

app.get('/health', (_req, res) => {
  res.json({ status: 'OK', service: 'dummy-processing-server' });
});

app.post('/process', authenticateService, async (req, res) => {
  const { jobId, videoRef, callbackUrl } = req.body;

  if (!jobId || !videoRef || !callbackUrl) {
    return res.status(400).json({
      message: 'jobId, videoRef, and callbackUrl are required',
    });
  }

  const delay = MIN_DELAY_MS + Math.floor(Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS));
  const preview = typeof videoRef === 'string' ? videoRef.slice(0, 80) : '—';

  logProcessing('VIDEO RECEIVED FOR PROCESSING', [
    `Job:          ${jobId}`,
    `Video ref:    ${preview}${videoRef.length > 80 ? '…' : ''}`,
    `Callback URL: ${callbackUrl}`,
    `Est. delay:   ${delay}ms`,
  ]);

  res.status(202).json({
    mode: 'async',
    message: 'Processing started',
    estimatedDelayMs: delay,
  });

  setImmediate(async () => {
    try {
      await sleep(delay);

      const resultText = randomString();

      logProcessing('PROCESSING COMPLETE — sending result back', [
        `Job:    ${jobId}`,
        `Result: ${resultText}`,
        `Target: ${callbackUrl}`,
        'Note:   Communication Manager will route this to the correct user',
      ]);

      const callbackResponse = await fetch(callbackUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Service-Key': SERVICE_KEY,
        },
        body: JSON.stringify({
          jobId,
          status: 'completed',
          result: { text: resultText },
        }),
      });

      if (!callbackResponse.ok) {
        const body = await callbackResponse.text();
        logProcessing('CALLBACK FAILED', [
          `Job:    ${jobId}`,
          `Status: ${callbackResponse.status}`,
          `Body:   ${body}`,
        ]);
      } else {
        logProcessing('CALLBACK SUCCESS', [
          `Job:    ${jobId}`,
          `Result: ${resultText}`,
          'Status: Communication Manager accepted the result',
        ]);
      }
    } catch (error) {
      logProcessing('PROCESSING ERROR', [
        `Job:   ${jobId}`,
        `Error: ${error.message}`,
      ]);
    }
  });
});

app.listen(PORT, () => {
  console.log(`Dummy processing server running on http://localhost:${PORT}`);
  console.log('[Processing Server] Console tracking enabled — watch for jobId + result lines');
});
