const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/roles');
const c = require('../controllers/adminNotificationsController');

// Mounted at /api/v1/admin in app.js (SB2-18, SB2-19). System administrators only.
// requireAuth and requireRole are added per route, because this router shares the
// /api/v1/admin path with routes/admin.js.
const router = express.Router();
const admin = [requireAuth, requireRole('admin')];

router.get('/delivery-failures', ...admin, c.listDeliveryFailures);
router.post('/delivery-failures/:id/retry', ...admin, c.retryDelivery);
router.get('/notification-templates', ...admin, c.getNotificationTemplates);
router.put('/notification-templates', ...admin, c.putNotificationTemplates);

module.exports = router;
