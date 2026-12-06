const mongoose = require('mongoose');
const Event = require('../models/Event');
const EventHistory = require('../models/EventHistory');
const Organisation = require('../models/Organisation');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { hasAffiliation, affiliatedOrgIds } = require('../middleware/roles');
const { validateEventInput } = require('../services/eventRules');
const { suggestAlternatives } = require('../services/alternatives');
const { findConflict, findEarlierClaim, conflictMessage, withVenueLock } = require('../services/conflict');
const { notifyApproversNewSubmission, notifyEventCancelled } = require('../services/notify');
const { EVENT_POPULATE, serializeEvent } = require('../utils/serializers');
const { loadActiveCategories, categoriesOnEdit, validateEventCategories } = require('../services/eventCategories');
const { SPEAKER_TYPES } = require('../services/eventRules');

const VALIDATION_MESSAGE = 'Some details need fixing. Check the highlighted fields and try again.';

// Event JSON comes from the one shared serializer (utils/serializers.js, C-05).

// ---------- response helpers ----------

// History entries from Section 6.1, oldest first
async function historyFor(eventId) {
  const entries = await EventHistory.find({ eventId })
    .sort({ createdAt: 1, _id: 1 })
    .populate('actorId', 'fullName');
  return entries.map((h) => ({
    fromStatus: h.fromStatus,
    toStatus: h.toStatus,
    actor: h.actorId ? { id: h.actorId.id, fullName: h.actorId.fullName } : null,
    actorRole: h.actorRole,
    comment: h.comment,
    createdAt: h.createdAt.toISOString(),
  }));
}

// A single event with its history, for organiser responses
async function respond(event) {
  await event.populate(EVENT_POPULATE);
  return serializeEvent(event, await historyFor(event._id), await loadActiveCategories());
}

// ---------- guards ----------

function throwIfFields(fields) {
  if (Object.keys(fields).length > 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', VALIDATION_MESSAGE, fields);
  }
}

// The caller must be an organiser of this organisation (NFR-SEC-03)
async function organisationForCreate(user, organisationId) {
  if (typeof organisationId !== 'string' || !mongoose.isValidObjectId(organisationId)) {
    throw new ApiError(400, 'VALIDATION_ERROR', VALIDATION_MESSAGE, { organisationId: 'Choose an organisation.' });
  }
  const notAllowed = new ApiError(
    403,
    'FORBIDDEN',
    'You can only create events for organisations you are linked to.'
  );
  if (!hasAffiliation(user, organisationId, 'organiser')) throw notAllowed;
  const organisation = await Organisation.findById(organisationId);
  if (!organisation) throw notAllowed;
  if (!organisation.isActive) {
    throw new ApiError(400, 'VALIDATION_ERROR', VALIDATION_MESSAGE, {
      organisationId: 'This organisation is not active.',
    });
  }
  return organisation;
}

async function ownEvent(user, id) {
  const event = await Event.findById(id);
  if (!event) throw new ApiError(404, 'NOT_FOUND', 'We could not find that event.');
  if (!hasAffiliation(user, event.organisationId, 'organiser')) {
    throw new ApiError(403, 'FORBIDDEN', 'You can only manage events of organisations you are linked to.');
  }
  return event;
}

const invalidStatus = (message) => new ApiError(409, 'INVALID_STATUS', message);

// ---------- handlers ----------

// GET /events/conflict-check  (FR-CNF-01, 02)
const conflictCheck = asyncHandler(async (req, res) => {
  const { venueId, startAt, endAt, excludeEventId } = req.query;
  const clash = await findConflict({
    venueId,
    startAt: new Date(startAt),
    endAt: new Date(endAt),
    excludeEventId,
  });
  if (!clash) return res.json({ conflict: false });
  // Up to 3 other slots (SB2-35, Could). The check must never fail because of this, so any
  // problem just means no suggestions.
  let alternatives = [];
  try {
    const capacity = Number.parseInt(req.query.capacity, 10);
    alternatives = await suggestAlternatives({
      venueId,
      startAt: new Date(startAt),
      endAt: new Date(endAt),
      clash,
      capacity: Number.isInteger(capacity) ? capacity : undefined,
      excludeEventId,
    });
  } catch (err) {
    console.error('alternatives failed:', err.message);
  }
  return res.json({
    conflict: true,
    alternatives,
    clashingEvent: {
      id: clash.id,
      title: clash.title,
      organisationName: clash.organisationId ? clash.organisationId.name : null,
      startAt: clash.startAt.toISOString(),
      endAt: clash.endAt.toISOString(),
      status: clash.status,
    },
  });
});

// POST /events  (FR-SUB-01 to 06, ATT-01). With saveAsDraft: true it saves a DRAFT (SB2-32).
const createEvent = asyncHandler(async (req, res) => {
  const organisation = await organisationForCreate(req.user, req.body.organisationId);
  const draft = req.body.saveAsDraft === true;
  const { fields, data } = await validateEventInput(req.body, organisation, { draft });
  throwIfFields(fields);

  // A draft holds no venue slot, so there is no conflict check and no history yet (D25).
  if (draft) {
    const saved = await Event.create({
      ...data,
      organisationId: organisation._id,
      createdBy: req.user._id,
      status: 'DRAFT',
    });
    return res.status(201).json(await respond(saved));
  }

  const event = await withVenueLock(data.venueId, async () => {
    const clash = await findConflict({ venueId: data.venueId, startAt: data.startAt, endAt: data.endAt });
    if (clash) throw new ApiError(409, 'VENUE_CONFLICT', conflictMessage(clash));

    const created = await Event.create({
      ...data,
      organisationId: organisation._id,
      createdBy: req.user._id,
      status: 'PENDING',
      slotClaimedAt: new Date(),
    });
    // Venue lock fix (D26): if another server claimed the slot first, undo and refuse.
    const earlier = await findEarlierClaim(created);
    if (earlier) {
      await Event.deleteOne({ _id: created._id });
      throw new ApiError(409, 'VENUE_CONFLICT', conflictMessage(earlier));
    }
    await EventHistory.create({
      eventId: created._id,
      fromStatus: null,
      toStatus: 'PENDING',
      actorId: req.user._id,
      actorRole: 'organiser',
      comment: '',
    });
    return created;
  });

  await notifyApproversNewSubmission(event, false);
  res.status(201).json(await respond(event));
});

// GET /my/events?status=  (FR-SUB-07)
const myEvents = asyncHandler(async (req, res) => {
  const filter = { organisationId: { $in: affiliatedOrgIds(req.user, 'organiser') } };
  if (req.query.status) filter.status = req.query.status;

  const events = await Event.find(filter).sort({ createdAt: -1 }).populate(EVENT_POPULATE);
  const categories = await loadActiveCategories();
  res.json({ total: events.length, events: events.map((e) => serializeEvent(e, undefined, categories)) });
});

// PUT /events/:id  (FR-SUB-08, SB2-32): a draft, or an event where changes were requested
const updateEvent = asyncHandler(async (req, res) => {
  const event = await ownEvent(req.user, req.params.id);
  if (!['DRAFT', 'CHANGES_REQUESTED'].includes(event.status)) {
    throw invalidStatus('Only drafts and events where changes were requested can be edited.');
  }
  const isDraft = event.status === 'DRAFT';

  const organisation = await Organisation.findById(event.organisationId); // the organisation cannot change
  const { fields, data } = await validateEventInput(req.body, organisation, { draft: isDraft });
  throwIfFields(fields);
  if (data.eventCategories !== undefined) {
    // Keep hidden (removed) keys unless the organiser changed the categories they can see
    data.eventCategories = categoriesOnEdit(event.eventCategories, data.eventCategories, await loadActiveCategories());
  }

  const save = async () => {
    const saved = await Event.findOneAndUpdate(
      { _id: event._id, status: event.status },
      { $set: data },
      { new: true }
    );
    if (!saved) throw invalidStatus('This event can no longer be edited.');
    return saved;
  };

  // A draft holds no slot, so it is not checked for a clash until it is submitted.
  if (isDraft) return res.json(await respond(await save()));

  const updated = await withVenueLock(data.venueId, async () => {
    const clash = await findConflict({
      venueId: data.venueId,
      startAt: data.startAt,
      endAt: data.endAt,
      excludeEventId: event._id, // ignore the event itself
    });
    if (clash) throw new ApiError(409, 'VENUE_CONFLICT', conflictMessage(clash));
    return save();
  });

  return res.json(await respond(updated));
});

// Moves an event into PENDING and claims its venue slot (D26). `from` is DRAFT or
// CHANGES_REQUESTED. If an older claim exists the change is undone and VENUE_CONFLICT is thrown.
async function enterPending(event, from, extraSet = {}) {
  return withVenueLock(event.venueId, async () => {
    const clash = await findConflict({
      venueId: event.venueId,
      startAt: event.startAt,
      endAt: event.endAt,
      excludeEventId: event._id,
    });
    if (clash) throw new ApiError(409, 'VENUE_CONFLICT', conflictMessage(clash));

    const moved = await Event.findOneAndUpdate(
      { _id: event._id, status: from },
      { $set: { ...extraSet, status: 'PENDING', slotClaimedAt: new Date() } },
      { new: true }
    );
    if (!moved) return null;
    const earlier = await findEarlierClaim(moved);
    if (earlier) {
      await Event.updateOne({ _id: moved._id }, { $set: { status: from, slotClaimedAt: event.slotClaimedAt || null } });
      throw new ApiError(409, 'VENUE_CONFLICT', conflictMessage(earlier));
    }
    return moved;
  });
}

// POST /events/:id/resubmit  (FR-APR-07)
const resubmitEvent = asyncHandler(async (req, res) => {
  const event = await ownEvent(req.user, req.params.id);
  if (event.status !== 'CHANGES_REQUESTED') {
    throw invalidStatus('Only events where changes were requested can be resubmitted.');
  }

  const resubmitted = await enterPending(event, 'CHANGES_REQUESTED');
  if (!resubmitted) throw invalidStatus('Only events where changes were requested can be resubmitted.');

  await EventHistory.create({
    eventId: resubmitted._id,
    fromStatus: 'CHANGES_REQUESTED',
    toStatus: 'PENDING',
    actorId: req.user._id,
    actorRole: 'organiser',
    comment: '',
  });
  await notifyApproversNewSubmission(resubmitted, true);
  res.json(await respond(resubmitted));
});

// POST /events/:id/submit  (SB2-32): a draft gets the full validation and the conflict check
const submitDraft = asyncHandler(async (req, res) => {
  const event = await ownEvent(req.user, req.params.id);
  if (event.status !== 'DRAFT') throw invalidStatus('Only drafts can be submitted.');

  const organisation = await Organisation.findById(event.organisationId);
  const id = (v) => (v ? String(v) : undefined);
  const { fields, data } = await validateEventInput(
    {
      organisationId: id(event.organisationId),
      title: event.title,
      description: event.description,
      eventType: event.eventType,
      startAt: event.startAt ? event.startAt.toISOString() : undefined,
      endAt: event.endAt ? event.endAt.toISOString() : undefined,
      isOnline: event.isOnline,
      venueId: id(event.venueId),
      capacity: event.capacity === null ? undefined : event.capacity,
      registrationRequired: event.registrationRequired,
      attendanceEnabled: event.attendanceEnabled,
      speakerName: event.speakerName,
      speakerDesignation: event.speakerDesignation,
      presenterName: event.presenterName,
      thesisTitle: event.thesisTitle,
      supervisorName: event.supervisorName,
      eventCategories: event.eventCategories,
    },
    organisation
  );
  throwIfFields(fields);
  delete data.eventCategories; // stored list stays as it is (hidden keys included)

  event.set(data); // the conflict check below needs the cleaned venue and times
  const submitted = await enterPending(event, 'DRAFT', data);
  if (!submitted) throw invalidStatus('Only drafts can be submitted.');

  await EventHistory.create({
    eventId: submitted._id,
    fromStatus: null,
    toStatus: 'PENDING',
    actorId: req.user._id,
    actorRole: 'organiser',
    comment: '',
  });
  await notifyApproversNewSubmission(submitted, false);
  res.json(await respond(submitted));
});

// DELETE /events/:id  (SB2-32): drafts only
const deleteDraft = asyncHandler(async (req, res) => {
  const event = await ownEvent(req.user, req.params.id);
  if (event.status !== 'DRAFT') throw invalidStatus('Only drafts can be deleted.');
  const result = await Event.deleteOne({ _id: event._id, status: 'DRAFT' });
  if (!result.deletedCount) throw invalidStatus('Only drafts can be deleted.');
  res.status(204).send();
});

// PATCH /events/:id/details  (SB2-33, SUB-09, Could): small corrections to an APPROVED event.
// Only the fields that are sent change. Date, venue and capacity cannot change here.
const updateDetails = asyncHandler(async (req, res) => {
  const event = await ownEvent(req.user, req.params.id);
  if (event.status !== 'APPROVED') throw invalidStatus('Only approved events can be corrected this way.');

  const body = req.body || {};
  const fields = {};
  const set = {};
  const clean = (v) => (typeof v === 'string' ? v.trim() : null);

  if (body.description !== undefined) {
    const v = clean(body.description);
    if (!v) fields.description = 'Enter a description.';
    else if (v.length > 2000) fields.description = 'The description can be at most 2000 characters.';
    else set.description = v;
  }
  if (SPEAKER_TYPES.includes(event.eventType)) {
    for (const [key, message] of [['speakerName', 'Enter the speaker name.'], ['speakerDesignation', 'Enter the speaker designation.']]) {
      if (body[key] === undefined) continue;
      const v = clean(body[key]);
      if (!v) fields[key] = message;
      else if (v.length > 150) fields[key] = 'This can be at most 150 characters.';
      else set[key] = v;
    }
  }
  if (body.eventCategories !== undefined) {
    const active = await loadActiveCategories();
    const result = validateEventCategories(body.eventCategories, active);
    if (result.error) fields.eventCategories = result.error;
    else set.eventCategories = categoriesOnEdit(event.eventCategories, result.keys, active);
  }
  throwIfFields(fields);
  if (!Object.keys(set).length) {
    throw new ApiError(400, 'VALIDATION_ERROR', VALIDATION_MESSAGE, {
      description: 'Send description, speakerName, speakerDesignation or eventCategories.',
    });
  }

  const saved = await Event.findOneAndUpdate({ _id: event._id, status: 'APPROVED' }, { $set: set }, { new: true });
  if (!saved) throw invalidStatus('Only approved events can be corrected this way.');
  res.json(await respond(saved));
});

// POST /events/:id/cancel  (FR-SUB-10)
const cancelEvent = asyncHandler(async (req, res) => {
  const event = await ownEvent(req.user, req.params.id);
  const cancellable = ['PENDING', 'CHANGES_REQUESTED', 'APPROVED'];
  if (!cancellable.includes(event.status)) {
    throw invalidStatus('This event can no longer be cancelled.');
  }

  const previous = event.status;
  const wasApproved = previous === 'APPROVED';
  const reason = typeof req.body.reason === 'string' ? req.body.reason.trim() : '';
  if (wasApproved && reason.length < 10) {
    throw new ApiError(400, 'VALIDATION_ERROR', VALIDATION_MESSAGE, {
      reason: 'Give a reason of at least 10 characters.',
    });
  }

  const cancelled = await Event.findOneAndUpdate(
    { _id: event._id, status: previous },
    { status: 'CANCELLED', cancelledAfterApproval: wasApproved, cancellationReason: reason || null },
    { new: true }
  );
  if (!cancelled) throw invalidStatus('This event can no longer be cancelled.');

  await EventHistory.create({
    eventId: cancelled._id,
    fromStatus: previous,
    toStatus: 'CANCELLED',
    actorId: req.user._id,
    actorRole: 'organiser',
    comment: reason,
  });
  if (wasApproved) await notifyEventCancelled(cancelled, reason); // students with an ACTIVE registration
  res.json(await respond(cancelled));
});

module.exports = {
  conflictCheck,
  createEvent,
  myEvents,
  updateEvent,
  resubmitEvent,
  submitDraft,
  deleteDraft,
  updateDetails,
  cancelEvent,
  serializeEvent,
  historyFor,
};