import { mockEnabled } from '../config';
import { cached } from '../utils/offlineCache';
import client from './client';
import * as mock from './mock/mockRegistrations';

// Registration endpoints (Sprint 2 doc 7.3). While mocks are on (config.js) the same
// functions answer from src/api/mock/mockRegistrations.js.

const useMock = () => mockEnabled('registrations');
const asList = (data, key) => (Array.isArray(data) ? data : (data && data[key]) || []);

// POST /events/:id/register -> 201 { registration, registeredCount, seatsLeft }
// 409 EVENT_FULL, ALREADY_REGISTERED, INVALID_STATUS. 400 REGISTRATION_NOT_REQUIRED, EVENT_ALREADY_STARTED.
export async function registerForEvent(eventId) {
  if (useMock()) return mock.register(eventId);
  const { data } = await client.post(`/events/${eventId}/register`);
  return data;
}

// DELETE /events/:id/register -> { registeredCount, seatsLeft }
export async function cancelRegistration(eventId) {
  if (useMock()) return mock.cancelRegistration(eventId);
  const { data } = await client.delete(`/events/${eventId}/register`);
  return data;
}

// GET /my/registrations?when=upcoming|past -> [{ registration, event }]
export async function getMyRegistrations({ when = 'upcoming' } = {}) {
  if (useMock()) return mock.getMyRegistrations({ when });
  return cached(`my-registrations:${when}`, async () => {
    const { data } = await client.get('/my/registrations', { params: { when } });
    return asList(data, 'registrations');
  });
}

// GET /events/:id/registrations?search= -> { total, capacity, items }  (organiser of the event, or admin)
export async function getEventRegistrations(eventId, { search } = {}) {
  if (useMock()) return mock.getEventRegistrations(eventId, { search });
  const params = search ? { search } : undefined;
  const { data } = await client.get(`/events/${eventId}/registrations`, { params });
  return data;
}
