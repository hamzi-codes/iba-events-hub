const express = require('express');
const { requireAuth } = require('../middleware/auth');
const c = require('../controllers/registrationsController');

// Mounted at /api/v1 in app.js (SB2-07, 08, 09). requireAuth per route, like browse.js.
const router = express.Router();

router.post('/events/:id/register', requireAuth, c.register);
router.delete('/events/:id/register', requireAuth, c.cancelRegistration);
router.get('/my/registrations', requireAuth, c.myRegistrations);
router.get('/events/:id/registrations', requireAuth, c.eventRegistrations);

module.exports = router;
