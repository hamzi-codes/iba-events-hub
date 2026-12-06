import { mockEnabled } from '../config';
import { cached } from '../utils/offlineCache';
import client from './client';
import * as mock from './mock/mockDiscover';

// Event categories, calendar and search (Sprint 2 doc 7.4, 7.8). Mocks answer from mockDiscover.js.

const useMock = () => mockEnabled('discover');

// GET /settings/event-categories -> [{ key, name, upcomingCount }] (active ones, in the admin's order)
export async function getEventCategories() {
  if (useMock()) return mock.getEventCategories();
  return cached('event-categories', async () => {
    const { data } = await client.get('/settings/event-categories');
    return Array.isArray(data) ? data : data.categories || [];
  });
}

// GET /calendar?month=YYYY-MM&category=&eventCategory= -> [{ id, title, startAt, endAt, organisationName, category, eventCategories, status }]
export async function getCalendar({ month, category, eventCategory }) {
  if (useMock()) return mock.getCalendar({ month, category, eventCategory });
  const params = { month };
  if (category && category !== 'all') params.category = category;
  if (eventCategory) params.eventCategory = eventCategory;
  return cached(`calendar:${month}:${category || 'all'}:${eventCategory || ''}`, async () => {
    const { data } = await client.get('/calendar', { params });
    return Array.isArray(data) ? data : data.events || [];
  });
}

// GET /events/search -> { total, items }. eventCategory is a list of keys, sent as a comma list.
export async function searchEvents({ q, category, eventCategory = [], from, to, registrationRequired } = {}) {
  if (useMock()) return mock.searchEvents({ q, category, eventCategory, from, to, registrationRequired });
  const params = {};
  if (q && q.trim()) params.q = q.trim();
  if (category && category !== 'all') params.category = category;
  if (eventCategory.length) params.eventCategory = eventCategory.join(',');
  if (from) params.from = from;
  if (to) params.to = to;
  if (registrationRequired !== undefined) params.registrationRequired = registrationRequired;
  const { data } = await client.get('/events/search', { params });
  return data;
}
