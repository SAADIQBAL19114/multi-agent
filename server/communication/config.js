const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });

const config = {
  jwtSecret: process.env.JWT_SECRET || 'communication-dev-secret-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  serviceKey: process.env.PROCESSING_SERVICE_KEY || 'dev-service-key',
  processingServerUrl: process.env.PROCESSING_SERVER_URL || 'http://localhost:4000',
  redisUrl: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  managerPublicUrl: process.env.COMMUNICATION_MANAGER_URL || 'http://localhost:5001',
  useQueue: process.env.USE_QUEUE === 'true',
};

module.exports = config;
