const mongoose = require('mongoose');
const { Event, Favourite, Reminder } = require('../models');
const { OFFSETS } = require('../models/Reminder');
const { ApiError } = require('../middleware/errorHandler');
const { visibleTo } = require('../utils/eventQueries');
const { EVENT_POPULATE, serializeEvent } = require('../utils/serializers');
const { loadActiveCategories } = require('../services/eventCategories');
const { loadViewerExtras } = require('../utils/viewer');

const NOT_FOUND = () => new ApiError(404, 'NOT_FOUND', 'This event could not be found.');

// A hidden event looks exactly like a missing one (404).
async function loadVisibleEvent(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw NOT_FOUND();
  const event = await Event.findOne({ $and: [{ _id: req.params.id }, visibleTo(req.user)] });
  if (!event) throw NOT_FOUND();
  return event;
}

// ---------- favourites (FR-ENG-01, 02) ----------

// PUT /events/:id/favourite. Safe to repeat.
async function addFavourite(req, res) {
  const event = await loadVisibleEvent(req);
  await Favourite.updateOne(
    { userId: req.user._id, eventId: event._id },
    { $setOnInsert: { userId: req.user._id, eventId: event._id } },
    { upsert: true }
  );
  res.json({ isFavourite: true });
}

// DELETE /events/:id/favourite. Safe to repeat, and works even if the event is hidden now.
async function removeFavourite(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw NOT_FOUND();
  await Favourite.deleteOne({ userId: req.user._id, eventId: req.params.id });
  res.json({ isFavourite: false });
}

// GET /my/favourites -> { upcoming, past }. Events the user can no longer see are left out.
async function myFavourites(req, res) {
  const favs = await Favourite.find({ userId: req.user._id }).select('eventId').lean();
  const events = await Event.find({ $and: [{ _id: { $in: favs.map((f) => f.eventId) } }, visibleTo(req.user)] })
    .sort({ startAt: 1, _id: 1 })
    .populate(EVENT_POPULATE);
  const categories = await loadActiveCategories();
  const extras = await loadViewerExtras(req.user._id, events.map((e) => e._id));
  const now = new Date();
  const shape = (e) => serializeEvent(e, undefined, categories, extras(e));
  res.json({
    upcoming: events.filter((e) => e.endAt > now).map(shape),
    past: events.filter((e) => e.endAt <= now).reverse().map(shape), // latest first
  });
}

// ---------- reminders (FR-ENG-04, D23) ----------

// GET /my/reminders. Only upcoming approved events, so cancelled ones disappear from the phone.
async function myReminders(req, res) {
  const rows = await Reminder.find({ userId: req.user._id }).lean();
  const events = await Event.find({
    _id: { $in: rows.map((r) => r.eventId) },
    status: 'APPROVED',
    startAt: { $gt: new Date() },
  })
    .select('title startAt')
    .sort({ startAt: 1, _id: 1 })
    .lean();
  res.json(
    events.map((e) => ({
      eventId: String(e._id),
      title: e.title,
      startAt: e.startAt.toISOString(),
      offsets: rows
        .filter((r) => String(r.eventId) === String(e._id))
        .map((r) => r.offsetMinutes)
        .sort((a, b) => a - b),
    }))
  );
}

// PUT /events/:id/reminders { offsets }. Replaces the whole set. An empty list removes all.
async function setReminders(req, res) {
  const event = await loadVisibleEvent(req);
  const offsets = req.body && req.body.offsets;
  const valid =
    Array.isArray(offsets) &&
    offsets.length <= 3 &&
    offsets.every((o) => OFFSETS.includes(o)) &&
    new Set(offsets).size === offsets.length;
  if (!valid) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Choose up to 3 reminder times: 15 minutes, 1 hour or 1 day.', {
      offsets: 'Use up to 3 of 15, 60 and 1440.',
    });
  }

  if (offsets.length > 0) {
    if (event.status !== 'APPROVED') {
      throw new ApiError(409, 'INVALID_STATUS', 'Reminders can only be set on approved events.');
    }
    const now = Date.now();
    if (offsets.some((o) => event.startAt.getTime() - o * 60000 <= now)) {
      throw new ApiError(400, 'INVALID_REMINDER', 'That reminder time has already passed.');
    }
  }

  await Reminder.deleteMany({ userId: req.user._id, eventId: event._id, offsetMinutes: { $nin: offsets } });
  for (const o of offsets) {
    await Reminder.updateOne(
      { userId: req.user._id, eventId: event._id, offsetMinutes: o },
      { $setOnInsert: { userId: req.user._id, eventId: event._id, offsetMinutes: o } },
      { upsert: true }
    );
  }
  res.json({ offsets: [...offsets].sort((a, b) => a - b) });
}

module.exports = { addFavourite, removeFavourite, myFavourites, myReminders, setReminders };
