const express = require('express');
const { requireAuth } = require('../middleware/auth');
const c = require('../controllers/meController');

// Mounted at /api/v1/me in app.js (SB2-17; profile and change password join in SB2-31).
const router = express.Router();

router.use(requireAuth);
router.get('/preferences', c.getPreferences);
router.put('/preferences', c.putPreferences);

module.exports = router;
