const http = require('http');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const session = require('express-session');
const bcrypt = require('bcrypt');
const { Parser } = require('json2csv');
const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
const Response = require('./models/Response');
const videoRoutes = require('./video/routes/video');
const videoUserRoutes = require('./video/routes/user');
const { setupCommunication } = require('./communication');

const app = express();
const PORT = process.env.PORT || 5001;
const frontendDistPath = path.resolve(__dirname, '..', 'dist');
global.activeUploads = 0;
global.MAX_CONCURRENT_UPLOADS = 5;

// MongoDB connection
const MONGO_URI = 'mongodb://ppm:A761_h827-ah5@141.24.208.32:27027/ppm?authSource=admin';

mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => console.log('✅ MongoDB connected successfully'))
  .catch(err => console.error('❌ MongoDB connection error:', err));

// Middleware
const normalizeOrigin = (origin) => origin.replace(/\/+$/, '');

const envAllowedOrigins = process.env.CORS_ORIGINS
  ? process.env.CORS_ORIGINS.split(',').map((o) => normalizeOrigin(o.trim())).filter(Boolean)
  : [];

const defaultAllowedOrigins = [
  'http://localhost:8080',
  'http://localhost:5173',
  'http://localhost:5001',
  'http://localhost:3000',
  'http://127.0.0.1:8080',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5001',
  'http://127.0.0.1:3000',
];

const allowedOrigins = [...new Set([...defaultAllowedOrigins, ...envAllowedOrigins])];

const isDevOriginAllowed = (origin) => {
  if (process.env.NODE_ENV === 'production') return false;

  try {
    const { hostname, port } = new URL(origin);
    const devPorts = new Set(['3000', '5173', '8080', '5001']);
    if (!devPorts.has(port)) return false;

    if (hostname === 'localhost' || hostname === '127.0.0.1') return true;

    return /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(hostname);
  } catch (_error) {
    return false;
  }
};

app.use(cors({
  origin(origin, callback) {
    if (!origin) {
      return callback(null, true);
    }
    const normalized = normalizeOrigin(origin);
    if (allowedOrigins.includes(normalized) || isDevOriginAllowed(normalized)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(session({
  secret: 'pedestrian-survey-secret-key-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: false, // Set to true in production with HTTPS
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Admin credentials (hardcoded for now - hash the password)
const ADMIN_USERNAME = 'qais';
const ADMIN_PASSWORD_HASH = bcrypt.hashSync('password7861212109', 10); // Change this password!

// Middleware to check admin authentication
const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.isAdmin) {
    return next();
  }
  return res.status(401).json({ message: 'Unauthorized' });
};

// Routes

// Submit survey response
app.post('/api/submit', async (req, res) => {
  try {
    const {
      email,
      residence,
      origin,
      gender,
      age,
      education,
      marital,
      children,
      employed,
      license,
      q1, q2, q3, q4, q5, q6, q7, q8, q9, q10, q11, q12
    } = req.body;

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }

    // Check for duplicate email
    const existingResponse = await Response.findOne({ email: email.toLowerCase() });
    if (existingResponse) {
      return res.status(400).json({ message: 'This email has already been used to submit a survey.' });
    }

    // Validate all required fields
    const requiredFields = [
      'residence', 'origin', 'gender', 'age', 'education',
      'marital', 'children', 'employed', 'license',
      'q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10', 'q11', 'q12'
    ];

    for (const field of requiredFields) {
      if (!req.body[field]) {
        return res.status(400).json({ message: `Missing required field: ${field}` });
      }
    }

    // Create new response
    const newResponse = new Response({
      email: email.toLowerCase(),
      residence,
      origin,
      gender,
      age,
      education,
      marital,
      children,
      employed,
      license,
      q1, q2, q3, q4, q5, q6, q7, q8, q9, q10, q11, q12
    });

    await newResponse.save();
    res.status(201).json({ message: 'Survey submitted successfully' });
  } catch (error) {
    console.error('Error submitting survey:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Admin login
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;

  if (username === ADMIN_USERNAME && bcrypt.compareSync(password, ADMIN_PASSWORD_HASH)) {
    req.session.isAdmin = true;
    res.json({ message: 'Login successful' });
  } else {
    res.status(401).json({ message: 'Invalid credentials' });
  }
});

// Admin logout
app.post('/api/admin/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: 'Logout failed' });
    }
    res.json({ message: 'Logout successful' });
  });
});

// Get all responses (admin only)
app.get('/api/responses', isAuthenticated, async (req, res) => {
  try {
    const responses = await Response.find().sort({ createdAt: -1 });
    res.json(responses);
  } catch (error) {
    console.error('Error fetching responses:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Delete one response (admin only)
app.delete('/api/responses/:id', isAuthenticated, async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid response id' });
    }

    const deleted = await Response.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Response not found' });
    }

    return res.json({ message: 'Response deleted successfully' });
  } catch (error) {
    console.error('Error deleting response:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Public aggregated response statistics for Thank You page chart
app.get('/api/responses/stats', async (_req, res) => {
  try {
    const responses = await Response.find({}, {
      q1: 1, q2: 1, q3: 1, q4: 1, q5: 1, q6: 1,
      q7: 1, q8: 1, q9: 1, q10: 1, q11: 1, q12: 1,
      _id: 0
    }).lean();

    const questionKeys = Array.from({ length: 12 }, (_, i) => `q${i + 1}`);
    const makeBucket = () => ({ Cross: 0, Wait: 0, Walk: 0, Look: 0 });
    const byQuestion = questionKeys.reduce((acc, key) => {
      acc[key] = makeBucket();
      return acc;
    }, {});

    for (const response of responses) {
      for (const key of questionKeys) {
        const value = response[key];
        if (value && byQuestion[key][value] !== undefined) {
          byQuestion[key][value] += 1;
        }
      }
    }

    return res.json({
      totalResponses: responses.length,
      byQuestion
    });
  } catch (error) {
    console.error('Error fetching response stats:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// Download CSV (admin only)
app.get('/api/download', isAuthenticated, async (req, res) => {
  try {
    const responses = await Response.find().lean();

    if (responses.length === 0) {
      return res.status(404).json({ message: 'No responses to download' });
    }

    const fields = [
      'email', 'residence', 'origin', 'gender', 'age', 'education',
      'marital', 'children', 'employed', 'license',
      'q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10', 'q11', 'q12'
    ];

    const json2csvParser = new Parser({ fields });
    const csv = json2csvParser.parse(responses);

    res.header('Content-Type', 'text/csv');
    res.attachment('survey-responses.csv');
    res.send(csv);
  } catch (error) {
    console.error('Error generating CSV:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Video recorder routes
app.use('/api/video/videos', videoRoutes);
app.use('/api/video/users', videoUserRoutes);
app.get('/api/video/server-status', (_req, res) => {
  res.json({ status: 'available' });
});

// Public endpoint to check if an email is already used
app.post('/api/check-email', async (req, res) => {
  try {
    const { email } = req.body;
    if (typeof email !== 'string') {
      return res.status(400).json({ message: 'Email is required', exists: false });
    }
    const emailTrimmed = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailTrimmed)) {
      return res.status(400).json({ message: 'Invalid email format', exists: false });
    }
    const existing = await Response.findOne({ email: emailTrimmed }).lean();
    return res.json({ exists: Boolean(existing) });
  } catch (err) {
    console.error('Error checking email:', err);
    return res.status(500).json({ message: 'Internal server error', exists: false });
  }
});

app.use(express.static(frontendDistPath));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) return next();
  return res.sendFile(path.join(frontendDistPath, 'index.html'));
});

const server = http.createServer(app);

setupCommunication(app, server)
  .then(() => {
    server.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log('📡 Communication Manager ready at /api/jobs');
    });
  })
  .catch((error) => {
    console.error('Failed to start communication manager:', error);
    process.exit(1);
  });
