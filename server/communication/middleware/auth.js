const jwt = require('jsonwebtoken');
const config = require('../config');

const authenticateUser = (req, res, next) => {
  const header = req.headers.authorization || '';
  const bearerToken = header.startsWith('Bearer ') ? header.slice(7) : null;
  const token = bearerToken || req.query.token || null;

  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.user = {
      id: payload.sub,
      email: payload.email,
    };
    return next();
  } catch (_error) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

const authenticateService = (req, res, next) => {
  const serviceKey = req.headers['x-service-key'];

  if (!serviceKey || serviceKey !== config.serviceKey) {
    return res.status(403).json({ message: 'Invalid service credentials' });
  }

  return next();
};

module.exports = {
  authenticateUser,
  authenticateService,
};
