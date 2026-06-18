const config = require('../config');

const dispatchToProcessingServer = async ({ jobId, videoRef, callbackUrl }) => {
  const response = await fetch(`${config.processingServerUrl}/process`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Service-Key': config.serviceKey,
    },
    body: JSON.stringify({ jobId, videoRef, callbackUrl }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Processing server error (${response.status}): ${body}`);
  }

  const data = await response.json().catch(() => ({}));
  return data;
};

module.exports = {
  dispatchToProcessingServer,
};
