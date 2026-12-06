const Venue = require('../models/Venue');
const { findConflict } = require('./conflict');

// Alternatives for a venue clash (SB2-35, FR-CNF-03, Could). Up to 3 options:
//   LATER_SAME_VENUE    the same venue, same length, starting when the clash ends (or the next free half hour)
//   OTHER_VENUE         the same time at another active venue that is free (and big enough, if a capacity is given)
//   EARLIER_SAME_VENUE  the same venue, same length, ending when the clash starts (or the last free half hour)
// An option must stay on the same Pakistan day (an event never crosses midnight, FR-SUB-05) and
// start in the future. This only helps the organiser choose: the real check runs again when the event is saved.
const MAX_OPTIONS = 3;
const STEP_MS = 30 * 60 * 1000;
const PKT_OFFSET_MS = 5 * 60 * 60 * 1000;
const MAX_STEPS = 12; // look up to 6 hours away

// Same Pakistan day? (Pakistan has no daylight saving, so a fixed +5 hours is right.)
const sameDay = (a, b) => Math.floor((a.getTime() + PKT_OFFSET_MS) / 86400000) === Math.floor((b.getTime() + PKT_OFFSET_MS) / 86400000);

// Walks from a first guess in one direction until a slot is free. `deps` lets a test replace the database.
async function walk({ venueId, start, length, direction, now, excludeEventId, deps }) {
  for (let i = 0; i < MAX_STEPS; i += 1) {
    const s = new Date(start.getTime() + direction * i * STEP_MS);
    const e = new Date(s.getTime() + length);
    if (s <= now || !sameDay(s, e)) return null;
    // eslint-disable-next-line no-await-in-loop
    const clash = await deps.findConflict({ venueId, startAt: s, endAt: e, excludeEventId });
    if (!clash) return { startAt: s, endAt: e };
  }
  return null;
}

const toOption = (type, venue, slot) => ({
  type,
  venueId: String(venue._id),
  venueName: venue.name,
  startAt: slot.startAt.toISOString(),
  endAt: slot.endAt.toISOString(),
});

async function suggestAlternatives({ venueId, startAt, endAt, clash, capacity, excludeEventId }, deps = { findConflict, listVenues: () => Venue.find({ isActive: true }).sort({ name: 1 }).lean() }, now = new Date()) {
  const length = endAt.getTime() - startAt.getTime();
  if (!venueId || !(length > 0)) return [];
  const venues = await deps.listVenues();
  const here = venues.find((v) => String(v._id) === String(venueId));
  const options = [];

  // 1. Later at the same venue: the clash's end is the natural first guess.
  if (here && clash) {
    const slot = await walk({ venueId, start: new Date(clash.endAt), length, direction: 1, now, excludeEventId, deps });
    if (slot) options.push(toOption('LATER_SAME_VENUE', here, slot));
  }

  // 2. The same time at another venue (up to 2, but leave room for the earlier option).
  const need = Number.isInteger(capacity) && capacity > 0 ? capacity : 0;
  let others = 0;
  for (const v of venues) {
    if (options.length >= MAX_OPTIONS - 1 || others >= 2) break;
    if (String(v._id) === String(venueId) || v.capacity < need) continue;
    // eslint-disable-next-line no-await-in-loop
    const busy = await deps.findConflict({ venueId: v._id, startAt, endAt, excludeEventId });
    if (!busy && startAt > now) {
      options.push(toOption('OTHER_VENUE', v, { startAt, endAt }));
      others += 1;
    }
  }

  // 3. Earlier at the same venue: it must end when the clash starts.
  if (here && clash && options.length < MAX_OPTIONS) {
    const first = new Date(new Date(clash.startAt).getTime() - length);
    const slot = await walk({ venueId, start: first, length, direction: -1, now, excludeEventId, deps });
    if (slot) options.push(toOption('EARLIER_SAME_VENUE', here, slot));
  }
  return options.slice(0, MAX_OPTIONS);
}

module.exports = { suggestAlternatives };
