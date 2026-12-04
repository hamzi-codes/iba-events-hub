const Event = require('../models/Event');
const { formatDate, formatTime } = require('./eventRules');

// Events that block a venue (decision D1). Rejected and cancelled do not.
const BLOCKING_STATUSES = ['PENDING', 'CHANGES_REQUESTED', 'APPROVED'];

// Returns the clashing event (with its organisation) or null.
// Online events have no venueId, so they never clash.
async function findConflict({ venueId, startAt, endAt, excludeEventId }) {
  if (!venueId) return null;
  const query = {
    venueId,
    status: { $in: BLOCKING_STATUSES },
    startAt: { $lt: endAt }, // starts before the new one ends
    endAt: { $gt: startAt }, // ends after the new one starts
  };
  if (excludeEventId) query._id = { $ne: excludeEventId };
  return Event.findOne(query).populate('organisationId', 'name');
}

function conflictMessage(clash) {
  const org = clash.organisationId ? clash.organisationId.name : 'another organisation';
  return (
    `This venue is already booked for ${clash.title} (${org}) from ` +
    `${formatTime(clash.startAt)} to ${formatTime(clash.endAt)} on ${formatDate(clash.startAt)}. ` +
    'Please choose another time or venue.'
  );
}

// A simple per-venue lock in memory (fine for one server). Two requests for the
// same venue run one after the other, so the check and the save cannot interleave.
const locks = new Map();

async function withVenueLock(venueId, fn) {
  if (!venueId) return fn();
  const key = String(venueId);
  const previous = locks.get(key) || Promise.resolve();
  let release;
  const mine = new Promise((resolve) => {
    release = resolve;
  });
  const chain = previous.then(() => mine);
  locks.set(key, chain);

  await previous;
  try {
    return await fn();
  } finally {
    release();
    if (locks.get(key) === chain) locks.delete(key);
  }
}

// Venue lock fix (D26, doc 6.12). The in-memory lock above only protects one server.
// On Vercel two requests can run on different instances, so after an event has been
// saved with slotClaimedAt = now we look for an overlapping event at the same venue
// that claimed the slot EARLIER (a tie goes to the smaller _id). If there is one, the
// caller undoes its own change and answers VENUE_CONFLICT. The older claim wins.
// Sprint 1 events have no slotClaimedAt and count as the oldest.
async function findEarlierClaim(event) {
  if (!event.venueId) return null;
  const mine = event.slotClaimedAt || new Date();
  return Event.findOne({
    _id: { $ne: event._id },
    venueId: event.venueId,
    status: { $in: BLOCKING_STATUSES },
    startAt: { $lt: event.endAt },
    endAt: { $gt: event.startAt },
    $or: [
      { slotClaimedAt: null },
      { slotClaimedAt: { $lt: mine } },
      { slotClaimedAt: mine, _id: { $lt: event._id } },
    ],
  }).populate('organisationId', 'name');
}

module.exports = { findConflict, findEarlierClaim, conflictMessage, withVenueLock, BLOCKING_STATUSES };