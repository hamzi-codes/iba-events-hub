const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { requireStudentOnly } = require('../middleware/roles');
const c = require('../controllers/registrationsController');

// Mounted at /api/v1 in app.js (SB2-07, 08, 09). requireAuth per route, like browse.js.
const router = express.Router();

router.post('/events/:id/register', requireAuth, requireStudentOnly, c.register);
router.delete('/events/:id/register', requireAuth, requireStudentOnly, c.cancelRegistration);
router.get('/my/registrations', requireAuth, requireStudentOnly, c.myRegistrations);
router.get('/events/:id/registrations', requireAuth, c.eventRegistrations);

module.exports = router;
