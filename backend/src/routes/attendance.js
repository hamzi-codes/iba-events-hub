const express = require('express');
const { requireAuth } = require('../middleware/auth');
const c = require('../controllers/attendanceController');

// Attendance and certificates (SB2-27, 28, 29). Mounted at /api/v1 in app.js.
const router = express.Router();

router.get('/events/:id/attendance', requireAuth, c.getAttendance);
router.put('/events/:id/attendance', requireAuth, c.saveAttendance);
router.post('/events/:id/attendance/finalise', requireAuth, c.finalise);
router.post('/events/:id/certificates/send', requireAuth, c.sendRemaining);
router.get('/my/certificates', requireAuth, c.myCertificates);
router.get('/my/certificates/:eventId/pdf', requireAuth, c.myCertificatePdf);

module.exports = router;
