const express = require('express');
const { requireAuth } = require('../middleware/auth');
const c = require('../controllers/settingsController');

// Mounted at /api/v1 in app.js (SB2-48). The Sprint 1 /settings/event-types route stays in browse.js.
const router = express.Router();

router.get('/settings/event-categories', requireAuth, c.getEventCategories);

module.exports = router;
