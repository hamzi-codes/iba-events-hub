const { User } = require('../models');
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

module.exports = { getPreferences, putPreferences };
