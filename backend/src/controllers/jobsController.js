const crypto = require('crypto');
const env = require('../config/env');
const { Event } = require('../models');
const { ApiError } = require('../middleware/errorHandler');
const { notifyApproversNewSubmission } = require('../services/notify');

const HOUR_MS = 60 * 60 * 1000;
const WAIT_MS = 48 * HOUR_MS; // an event must have waited this long
const GAP_MS = 24 * HOUR_MS; // between two reminders
const MAX_REMINDERS = 3;
const BATCH = 100;

// Same length-safe, timing-safe comparison for every call.
function secretMatches(given) {
  if (!env.jobsSecret || typeof given !== 'string') return false;
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(env.jobsSecret).digest();
  return crypto.timingSafeEqual(a, b);
}

// POST /jobs/pending-reminders (SB2-06, doc 6.11, Could). Called once a day by a scheduler.
// Finds PENDING events waiting more than 48 hours (reminded fewer than 3 times, last reminder
// over 24 hours ago) and sends the approver alert again. Returns { reminded }.
async function pendingReminders(req, res) {
  if (!secretMatches(req.get('x-jobs-secret'))) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'This call needs the jobs secret.');
  }
  const now = Date.now();
  const waitingBefore = new Date(now - WAIT_MS);
  const remindedBefore = new Date(now - GAP_MS);
  const due = {
    status: 'PENDING',
    approverReminderCount: { $lt: MAX_REMINDERS },
    $and: [
      { $or: [{ slotClaimedAt: { $lte: waitingBefore } }, { slotClaimedAt: null, createdAt: { $lte: waitingBefore } }] },
      { $or: [{ lastApproverReminderAt: null }, { lastApproverReminderAt: { $lte: remindedBefore } }] },
    ],
  };

  const events = await Event.find(due).sort({ createdAt: 1 }).limit(BATCH);
  let reminded = 0;
  for (const event of events) {
    // The update repeats the conditions, so two calls at once cannot remind twice.
    const claimed = await Event.findOneAndUpdate(
      { _id: event._id, ...due },
      { $inc: { approverReminderCount: 1 }, $set: { lastApproverReminderAt: new Date() } },
      { new: true }
    );
    if (!claimed) continue;
    await notifyApproversNewSubmission(claimed, false);
    reminded += 1;
  }
  res.json({ reminded });
}

module.exports = { pendingReminders };
