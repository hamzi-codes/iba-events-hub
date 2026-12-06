const express = require('express');
const c = require('../controllers/jobsController');

// Mounted at /api/v1/jobs in app.js (SB2-06). No login: the x-jobs-secret header is the key.
const router = express.Router();

router.post('/pending-reminders', c.pendingReminders);

module.exports = router;
