import { getCurrentUser } from './mockAuth';
import { EVENT_CATEGORIES, canSeeEvent, categoriesForEvent, events, findOrg, toEventObject } from './mockData';
import { delay } from './mockUtils';
import { ApiError } from '../ApiError';
import { isUpcoming, monthKey, toUtcIso } from '../../utils/dates';

// Mock versions of GET /settings/event-categories, /calendar and /events/search (doc 7.4, 7.8).

const bad = (field, message) => new ApiError({ status: 400, code: 'VALIDATION_ERROR', message, fields: { [field]: message } });

// GET /settings/event-categories -> [{ key, name, upcomingCount }]
export async function getEventCategories() {
  await delay(200);
  const user = await getCurrentUser();
  return EVENT_CATEGORIES.map((c) => ({
    ...c,
    upcomingCount: events.filter(
      (ev) => canSeeEvent(user, ev) && ev.status === 'APPROVED' && isUpcoming(ev.endAt) && categoriesForEvent(ev.id).some((x) => x.key === c.key)
    ).length,
  }));
}

const orgCategory = (ev) => (findOrg(ev.organisationId) || {}).category;

// GET /calendar?month=YYYY-MM&category=&eventCategory=
export async function getCalendar({ month, category, eventCategory }) {
  await delay(250);
  const user = await getCurrentUser();
  return events
    .filter((ev) => canSeeEvent(user, ev) && monthKey(ev.startAt) === month)
    .filter((ev) => !category || category === 'all' || orgCategory(ev) === category)
    .filter((ev) => !eventCategory || categoriesForEvent(ev.id).some((c) => c.key === eventCategory))
    .sort((a, b) => new Date(a.startAt) - new Date(b.startAt))
    .map((ev) => ({
      id: ev.id,
      title: ev.title,
      startAt: ev.startAt,
      endAt: ev.endAt,
      organisationName: (findOrg(ev.organisationId) || {}).name || '',
      category: orgCategory(ev),
      eventCategories: categoriesForEvent(ev.id),
      status: ev.status,
    }));
}

// GET /events/search?q=&category=&eventCategory=a,b&from=&to=&registrationRequired=
export async function searchEvents({ q = '', category, eventCategory = [], from, to, registrationRequired } = {}) {
  await delay(300);
  const user = await getCurrentUser();
  const text = q.trim().toLowerCase();
  const keys = Array.isArray(eventCategory) ? eventCategory : String(eventCategory || '').split(',').filter(Boolean);
  const hasFilter = (category && category !== 'all') || keys.length > 0 || from || to || registrationRequired !== undefined;
  if (text.length === 1 || (!text && !hasFilter)) throw bad('q', 'Type at least 2 characters or choose a filter.');
  const fromTime = from ? new Date(toUtcIso(from, '00:00')).getTime() : null;
  const toTime = to ? new Date(toUtcIso(to, '23:59')).getTime() : null;
  const items = events
    .filter((ev) => canSeeEvent(user, ev))
    .filter((ev) => !text || ev.title.toLowerCase().includes(text) || (ev.description || '').toLowerCase().includes(text) || (findOrg(ev.organisationId)?.name || '').toLowerCase().includes(text))
    .filter((ev) => !category || category === 'all' || orgCategory(ev) === category)
    .filter((ev) => keys.length === 0 || categoriesForEvent(ev.id).some((c) => keys.includes(c.key)))
    .filter((ev) => fromTime === null || new Date(ev.startAt).getTime() >= fromTime)
    .filter((ev) => toTime === null || new Date(ev.startAt).getTime() <= toTime)
    .filter((ev) => registrationRequired === undefined || ev.registrationRequired === registrationRequired)
    .sort((a, b) => new Date(a.startAt) - new Date(b.startAt))
    .slice(0, 100)
    .map((ev) => toEventObject(ev, { userId: user.id }));
  return { total: items.length, items };
}
