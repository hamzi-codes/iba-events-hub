const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { passwordRules } = require('../middleware/passwordRules');
const c = require('../controllers/meController');

// Mounted at /api/v1/me in app.js (SB2-17; profile and change password join in SB2-31).
const router = express.Router();

router.use(requireAuth);
router.get('/preferences', c.getPreferences);
router.put('/preferences', c.putPreferences);
router.put(
  '/profile',
  [
    body('fullName')
      .isString().withMessage('Enter your full name.').bail()
      .trim()
      .isLength({ min: 2, max: 60 }).withMessage('Your name must be 2 to 60 characters.'),
  ],
  validate,
  c.putProfile
);
router.post(
  '/change-password',
  [
    body('currentPassword').isString().withMessage('Enter your current password.').bail().notEmpty().withMessage('Enter your current password.'),
    ...passwordRules('newPassword', 'confirmPassword'),
  ],
  validate,
  c.changePassword
);

module.exports = router;
