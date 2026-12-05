const mongoose = require('mongoose');
const { Event, Registration, User } = require('../models');
const { ApiError } = require('../middleware/errorHandler');
const { hasAffiliation } = require('../middleware/roles');
const { visibleTo } = require('../utils/eventQueries');
const { EVENT_POPULATE, serializeEvent, seatsLeft } = require('../utils/serializers');
const { loadActiveCategories } = require('../services/eventCategories');
const { notifyRegistrationConfirmed } = require('../services/notify');

const NOT_FOUND = () => new ApiError(404, 'NOT_FOUND', 'This event could not be found.');

// A hidden event looks exactly like a missing one (404).
async function loadVisibleEvent(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw NOT_FOUND();
  const event = await Event.findOne({ $and: [{ _id: req.params.id }, visibleTo(req.user)] });
  if (!event) throw NOT_FOUND();
  return event;
}

const shapeRegistration = (r) => ({
  status: r.status,
  registeredAt: r.registeredAt.toISOString(),
});

// POST /events/:id/register (FR-REG-01, 02). One atomic update takes the seat (doc 6.2).
async function register(req, res) {
  const event = await loadVisibleEvent(req);
  const now = new Date();

  if (event.status !== 'APPROVED') {
    throw new ApiError(409, 'INVALID_STATUS', 'This event is not open for registration.');
  }
  if (!event.registrationRequired) {
    throw new ApiError(400, 'REGISTRATION_NOT_REQUIRED', 'This event does not need registration.');
  }
  if (event.startAt <= now) {
    throw new ApiError(400, 'EVENT_ALREADY_STARTED', 'This event has already started.');
  }
  const existing = await Registration.findOne({ eventId: event._id, userId: req.user._id });
  if (existing && existing.status === 'ACTIVE') {
    throw new ApiError(409, 'ALREADY_REGISTERED', 'You are already registered for this event.');
  }

  // Take a seat, only while there is room. No capacity means no limit.
  const seatFilter = {
    _id: event._id,
    status: 'APPROVED',
    registrationRequired: true,
    startAt: { $gt: now },
  };
  if (event.capacity != null) seatFilter.$expr = { $lt: ['$registeredCount', '$capacity'] };
  const updated = await Event.findOneAndUpdate(seatFilter, { $inc: { registeredCount: 1 } }, { new: true });
  if (!updated) {
    // Find out why: the event changed, or it just filled up.
    const fresh = await Event.findById(event._id).lean();
    if (!fresh || fresh.status !== 'APPROVED') {
      throw new ApiError(409, 'INVALID_STATUS', 'This event is not open for registration.');
    }
    if (fresh.startAt <= new Date()) {
      throw new ApiError(400, 'EVENT_ALREADY_STARTED', 'This event has already started.');
    }
    throw new ApiError(409, 'EVENT_FULL', 'This event is full.');
  }

  // Create the registration, or switch an old cancelled one back on (D19).
  let registration;
  try {
    registration = await Registration.findOneAndUpdate(
      { eventId: event._id, userId: req.user._id, status: 'CANCELLED' },
      { $set: { status: 'ACTIVE', registeredAt: new Date(), cancelledAt: null, attended: false } },
      { new: true }
    );
    if (!registration) {
      registration = await Registration.create({ eventId: event._id, userId: req.user._id });
    }
  } catch (err) {
    await Event.updateOne({ _id: event._id }, { $inc: { registeredCount: -1 } }); // give the seat back
    if (err && err.code === 11000) {
      throw new ApiError(409, 'ALREADY_REGISTERED', 'You are already registered for this event.');
    }
    throw err;
  }

  await notifyRegistrationConfirmed(req.user._id, updated); // never throws
  res.status(201).json({
    registration: shapeRegistration(registration),
    registeredCount: updated.registeredCount,
    seatsLeft: seatsLeft(updated),
  });
}

// DELETE /events/:id/register (FR-REG-03). Allowed until the event starts.
async function cancelRegistration(req, res) {
  const event = await loadVisibleEvent(req);
  if (event.startAt <= new Date()) {
    throw new ApiError(400, 'EVENT_ALREADY_STARTED', 'This event has already started.');
  }
  const changed = await Registration.findOneAndUpdate(
    { eventId: event._id, userId: req.user._id, status: 'ACTIVE' },
    { $set: { status: 'CANCELLED', cancelledAt: new Date() } }
  );
  if (!changed) throw new ApiError(409, 'NOT_REGISTERED', 'You are not registered for this event.');

  const updated = await Event.findOneAndUpdate(
    { _id: event._id },
    { $inc: { registeredCount: -1 } },
    { new: true }
  );
  res.json({ registeredCount: updated.registeredCount, seatsLeft: seatsLeft(updated) });
}

// GET /my/registrations?when=upcoming|past (FR-REG-04)
async function myRegistrations(req, res) {
  const when = req.query.when === undefined ? 'upcoming' : req.query.when;
  if (when !== 'upcoming' && when !== 'past') {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Choose upcoming or past.', { when: 'Use upcoming or past.' });
  }
  const regs = await Registration.find({ userId: req.user._id }).populate({
    path: 'eventId',
    populate: EVENT_POPULATE,
  });
  const now = new Date();
  const categories = await loadActiveCategories();
  const rows = regs
    .filter((r) => r.eventId)
    .filter((r) => (when === 'upcoming' ? r.eventId.endAt > now : r.eventId.endAt <= now))
    .sort((a, b) =>
      when === 'upcoming' ? a.eventId.startAt - b.eventId.startAt : b.eventId.startAt - a.eventId.startAt
    )
    .map((r) => ({
      registration: shapeRegistration(r),
      event: serializeEvent(r.eventId, undefined, categories, { myRegistration: shapeRegistration(r) }),
    }));
  res.json(rows);
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /events/:id/registrations?search= (FR-REG-05). Organiser of that organisation, or admin.
async function eventRegistrations(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw NOT_FOUND();
  const event = await Event.findById(req.params.id).lean();
  if (!event) throw NOT_FOUND();
  const isAdmin = req.user.roles.includes('admin');
  if (!isAdmin && !hasAffiliation(req.user, event.organisationId, 'organiser')) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to do that.');
  }

  const filter = { eventId: event._id, status: 'ACTIVE' };
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) {
    const users = await User.find({ fullName: new RegExp(escapeRegex(search), 'i') }).select('_id').lean();
    filter.userId = { $in: users.map((u) => u._id) };
  }
  const regs = await Registration.find(filter).sort({ registeredAt: 1, _id: 1 }).populate('userId', 'fullName email');
  const total = await Registration.countDocuments({ eventId: event._id, status: 'ACTIVE' });
  res.json({
    total,
    capacity: event.capacity,
    items: regs
      .filter((r) => r.userId)
      .map((r) => ({
        userId: String(r.userId._id),
        fullName: r.userId.fullName,
        email: r.userId.email,
        registeredAt: r.registeredAt.toISOString(),
        attended: r.attended,
      })),
  });
}

module.exports = { register, cancelRegistration, myRegistrations, eventRegistrations };
