const express = require('express');
const { requireAuth } = require('../middleware/auth');
const c = require('../controllers/followsController');

// Mounted at /api/v1 in app.js (SB2-10). requireAuth per route, like browse.js.
const router = express.Router();

router.put('/organisations/:id/follow', requireAuth, c.follow);
router.delete('/organisations/:id/follow', requireAuth, c.unfollow);
router.get('/my/follows', requireAuth, c.myFollows);

module.exports = router;
