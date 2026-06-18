const express = require('express');
const { handleCompleteJob } = require('../controllers/internalController');
const { authenticateService } = require('../middleware/auth');

const router = express.Router();

router.post('/jobs/:jobId/complete', authenticateService, handleCompleteJob);

module.exports = router;
