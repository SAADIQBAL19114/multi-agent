const jobRoutes = require('./routes/jobs');
const internalRoutes = require('./routes/internal');
const { initWebSocket } = require('./services/websocketService');
const { initQueue } = require('./services/queueService');

const setupCommunication = async (app, server) => {
  app.use('/api/jobs', jobRoutes);
  app.use('/api/internal', internalRoutes);

  initWebSocket(server);
  await initQueue();

  console.log('[Communication Manager] Console tracking enabled — watch for user + jobId + result lines');
};

module.exports = {
  setupCommunication,
};
