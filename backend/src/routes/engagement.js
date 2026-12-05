const express = require('express');
const { requireAuth } = require('../middleware/auth');
const c = require('../controllers/engagementController');

// Favourites and reminders (SB2-24, 26). Mounted at /api/v1 in app.js.
const router = express.Router();

router.put('/events/:id/favourite', requireAuth, c.addFavourite);
router.delete('/events/:id/favourite', requireAuth, c.removeFavourite);
router.get('/my/favourites', requireAuth, c.myFavourites);
router.get('/my/reminders', requireAuth, c.myReminders);
router.put('/events/:id/reminders', requireAuth, c.setReminders);

module.exports = router;
