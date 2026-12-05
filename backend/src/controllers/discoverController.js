const { Event, Organisation, Registration } = require('../models');
const { CATEGORIES } = require('../models/Organisation');
const { ApiError } = require('../middleware/errorHandler');
const { visibleTo } = require('../utils/eventQueries');
const { EVENT_POPULATE, serializeEvent } = require('../utils/serializers');
const { loadActiveCategories, categoriesForEvent } = require('../services/eventCategories');

const PKT = '+05:00'; // Pakistan time, no daylight saving
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const bad = (field, message) => new ApiError(400, 'VALIDATION_ERROR', message, { [field]: message });

// Organisation ids for a category (society, school, department). 'all' or empty means no filter.
async function orgIdsFor(category) {
  if (category === undefined || category === '' || category === 'all') return null;
  if (!CATEGORIES.includes(category)) throw bad('category', 'Use all, society, school or department.');
  return Organisation.find({ category }).distinct('_id');
}

// A date-only value means that Pakistan day. Returns a Date.
function parseDay(value, name, endOfDay) {
  if (typeof value !== 'string') throw bad(name, 'Use a date like 2026-11-24.');
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const d = new Date(dateOnly ? `${value}T00:00:00${PKT}` : value);
  if (Number.isNaN(d.getTime())) throw bad(name, 'Use a date like 2026-11-24.');
  return dateOnly && endOfDay ? new Date(d.getTime() + 24 * 3600e3 - 1) : d;
}

// GET /calendar?month=YYYY-MM&category=&eventCategory= (FR-CAL-01, CAT-04)
async function calendar(req, res) {
  const { month, eventCategory } = req.query;
  const match = /^(\d{4})-(\d{2})$/.exec(typeof month === 'string' ? month : '');
  if (!match || Number(match[2]) < 1 || Number(match[2]) > 12) throw bad('month', 'Use a month like 2026-11.');
  const year = Number(match[1]);
  const mon = Number(match[2]);
  const start = new Date(`${match[1]}-${match[2]}-01T00:00:00${PKT}`);
  const nextYear = mon === 12 ? year + 1 : year;
  const nextMon = mon === 12 ? 1 : mon + 1;
  const end = new Date(`${nextYear}-${String(nextMon).padStart(2, '0')}-01T00:00:00${PKT}`);

  const and = [visibleTo(req.user), { startAt: { $gte: start, $lt: end } }];
  const orgIds = await orgIdsFor(req.query.category);
  if (orgIds) and.push({ organisationId: { $in: orgIds } });
  if (typeof eventCategory === 'string' && eventCategory) and.push({ eventCategories: eventCategory });

  const events = await Event.find({ $and: and }).sort({ startAt: 1, _id: 1 }).populate(EVENT_POPULATE);
  const categories = await loadActiveCategories();
  res.json(
    events.map((e) => ({
      id: String(e._id),
      title: e.title,
      startAt: e.startAt.toISOString(),
      endAt: e.endAt.toISOString(),
      organisationName: e.organisationId ? e.organisationId.name : null,
      category: e.organisationId ? e.organisationId.category : null,
      eventCategories: categoriesForEvent(e.eventCategories, categories),
      status: e.status,
    }))
  );
}

// GET /events/search (FR-BRW-10, CAT-04)
async function search(req, res, next) {
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const keys =
    typeof req.query.eventCategory === 'string'
      ? req.query.eventCategory.split(',').map((k) => k.trim()).filter(Boolean)
      : [];
  const hasCategory = req.query.category !== undefined && req.query.category !== '' && req.query.category !== 'all';
  const hasFilter =
    hasCategory ||
    keys.length > 0 ||
    req.query.from !== undefined ||
    req.query.to !== undefined ||
    req.query.registrationRequired !== undefined;

  if (q.length === 1 || (q.length === 0 && !hasFilter)) {
    throw bad('q', 'Type at least 2 characters or choose a filter.');
  }

  const and = [visibleTo(req.user)];
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    const orgs = await Organisation.find({ name: rx }).distinct('_id');
    and.push({ $or: [{ title: rx }, { description: rx }, { organisationId: { $in: orgs } }] });
  }
  const orgIds = await orgIdsFor(req.query.category);
  if (orgIds) and.push({ organisationId: { $in: orgIds } });
  if (keys.length) and.push({ eventCategories: { $in: keys } }); // any match; unknown keys match nothing
  if (req.query.from !== undefined) and.push({ startAt: { $gte: parseDay(req.query.from, 'from', false) } });
  if (req.query.to !== undefined) and.push({ startAt: { $lte: parseDay(req.query.to, 'to', true) } });
  if (req.query.registrationRequired !== undefined) {
    if (!['true', 'false'].includes(req.query.registrationRequired)) {
      throw bad('registrationRequired', 'Use true or false.');
    }
    and.push({ registrationRequired: req.query.registrationRequired === 'true' });
  }

  const events = await Event.find({ $and: and }).sort({ startAt: 1, _id: 1 }).limit(100).populate(EVENT_POPULATE);
  const categories = await loadActiveCategories();
  const regs = await Registration.find({ userId: req.user._id, eventId: { $in: events.map((e) => e._id) } }).lean();
  const mine = new Map(regs.map((r) => [String(r.eventId), { status: r.status, registeredAt: r.registeredAt.toISOString() }]));
  res.json({
    total: events.length,
    items: events.map((e) => serializeEvent(e, undefined, categories, { myRegistration: mine.get(String(e._id)) })),
  });
}

module.exports = { calendar, search };
