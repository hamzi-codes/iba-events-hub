const express = require('express');
const { requireAuth } = require('../middleware/auth');
const c = require('../controllers/discoverController');

// Mounted at /api/v1 in app.js (SB2-21, 22, 50). /events/search must be found before
// /events/:id, so app.js mounts this router before the browse router.
const router = express.Router();

router.get('/calendar', requireAuth, c.calendar);
router.get('/events/search', requireAuth, c.search);

module.exports = router;
