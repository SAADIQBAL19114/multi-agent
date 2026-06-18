const express = require('express');
const {
  upload,
  handleLogin,
  handleSignup,
  handleCreateJob,
  handleGetJob,
  handleListJobs,
  handleStreamJobVideo,
} = require('../controllers/jobController');
const { authenticateUser } = require('../middleware/auth');

const router = express.Router();

router.post('/auth/login', handleLogin);
router.post('/auth/signup', handleSignup);
router.post('/', authenticateUser, upload.single('video'), handleCreateJob);
router.get('/', authenticateUser, handleListJobs);
router.get('/:jobId/video', authenticateUser, handleStreamJobVideo);
router.get('/:jobId', authenticateUser, handleGetJob);

module.exports = router;
