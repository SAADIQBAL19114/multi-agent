const { WebSocketServer } = require('ws');
const jwt = require('jsonwebtoken');
const url = require('url');
const config = require('../config');

let wss;
const userSockets = new Map();

const addSocket = (userId, socket) => {
  if (!userSockets.has(userId)) {
    userSockets.set(userId, new Set());
  }
  userSockets.get(userId).add(socket);
};

const removeSocket = (userId, socket) => {
  const sockets = userSockets.get(userId);
  if (!sockets) return;
  sockets.delete(socket);
  if (sockets.size === 0) {
    userSockets.delete(userId);
  }
};

const broadcastJobUpdate = (userId, jobPayload) => {
  const sockets = userSockets.get(userId);
  if (!sockets || sockets.size === 0) return false;

  const message = JSON.stringify({
    type: 'job.update',
    ...jobPayload,
  });

  for (const socket of sockets) {
    if (socket.readyState === 1) {
      socket.send(message);
    }
  }

  return true;
};

const initWebSocket = (server) => {
  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (socket, request) => {
    const { query } = url.parse(request.url, true);
    const token = query.token;

    if (!token) {
      socket.close(1008, 'Missing token');
      return;
    }

    let userId;
    try {
      const payload = jwt.verify(token, config.jwtSecret);
      userId = payload.sub;
    } catch (_error) {
      socket.close(1008, 'Invalid token');
      return;
    }

    addSocket(userId, socket);
    console.log(`[Communication Manager] WebSocket connected → userId=${userId}`);

    socket.send(JSON.stringify({
      type: 'connection.ready',
      message: 'WebSocket connected',
    }));

    socket.on('close', () => removeSocket(userId, socket));
    socket.on('error', () => removeSocket(userId, socket));
  });

  console.log('✅ WebSocket server ready at /ws');
};

module.exports = {
  initWebSocket,
  broadcastJobUpdate,
};
