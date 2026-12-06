const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { requireStudentOnly } = require('../middleware/roles');
const c = require('../controllers/engagementController');

// Favourites and reminders (SB2-24, 26). Mounted at /api/v1 in app.js.
const router = express.Router();

router.put('/events/:id/favourite', requireAuth, requireStudentOnly, c.addFavourite);
router.delete('/events/:id/favourite', requireAuth, requireStudentOnly, c.removeFavourite);
router.get('/my/favourites', requireAuth, requireStudentOnly, c.myFavourites);
router.get('/my/reminders', requireAuth, requireStudentOnly, c.myReminders);
router.put('/events/:id/reminders', requireAuth, requireStudentOnly, c.setReminders);

module.exports = router;
