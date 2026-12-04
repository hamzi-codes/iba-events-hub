const express = require('express');
const { requireAuth } = require('../middleware/auth');
const c = require('../controllers/notificationsController');

// Mounted at /api/v1/notifications in app.js (SB2-14).
const router = express.Router();

router.use(requireAuth);
router.get('/', c.list);
router.post('/read-all', c.markAllRead); // before /:id/read so it is never read as an id
router.post('/:id/read', c.markRead);

module.exports = router;
