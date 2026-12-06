const bcrypt = require('bcryptjs');
const { User } = require('../models');
const { signToken } = require('../middleware/auth');
const { userResponse } = require('./auth');
const { ApiError } = require('../middleware/errorHandler');

const prefsOf = (user) => {
  const p = user.notificationPrefs || {};
  return { newEventEmail: p.newEventEmail !== false, newEventInApp: p.newEventInApp !== false };
};

// GET /me/preferences (SB2-17)
async function getPreferences(req, res) {
  res.json(prefsOf(req.user));
}

// PUT /me/preferences. Only the two new-event switches can be changed. Booleans only.
async function putPreferences(req, res) {
  const body = req.body || {};
  const fields = {};
  const update = {};
  for (const key of ['newEventEmail', 'newEventInApp']) {
    if (body[key] === undefined) continue;
    if (typeof body[key] !== 'boolean') fields[key] = 'Use true or false.';
    else update[`notificationPrefs.${key}`] = body[key];
  }
  if (Object.keys(fields).length || !Object.keys(update).length) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Send newEventEmail and/or newEventInApp as true or false.', fields);
  }
  const user = await User.findByIdAndUpdate(req.user._id, { $set: update }, { new: true }).lean();
  res.json(prefsOf(user));
}

// PUT /me/profile (SB2-31). Only the name can change. The email stays as it is.
async function putProfile(req, res) {
  const user = await User.findByIdAndUpdate(req.user._id, { $set: { fullName: req.body.fullName } }, { new: true });
  res.json({ user: await userResponse(user) });
}

// POST /me/change-password (SB2-31). Ends all other sessions and returns a new token for this one.
async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  const match = await bcrypt.compare(currentPassword, req.user.passwordHash);
  if (!match) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Some details need fixing. Check the highlighted fields and try again.', {
      currentPassword: 'That is not your current password.',
    });
  }
  if (currentPassword === newPassword) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Some details need fixing. Check the highlighted fields and try again.', {
      newPassword: 'Choose a password different from the current one.',
    });
  }
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { passwordHash: await bcrypt.hash(newPassword, 10) }, $inc: { tokenVersion: 1 } },
    { new: true }
  );
  res.json({ token: signToken(user) });
}

module.exports = { getPreferences, putPreferences, putProfile, changePassword };
