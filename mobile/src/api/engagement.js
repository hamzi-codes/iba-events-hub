import { mockEnabled } from '../config';
import client from './client';
import * as mock from './mock/mockEngagement';

// Favourites and reminders (Sprint 2 doc 7.4). Mocks answer from mockEngagement.js.

const useMock = () => mockEnabled('engagement');

// PUT /events/:id/favourite -> { isFavourite: true }
export async function addFavourite(eventId) {
  if (useMock()) return mock.addFavourite(eventId);
  const { data } = await client.put(`/events/${eventId}/favourite`);
  return data;
}

// DELETE /events/:id/favourite -> { isFavourite: false }
export async function removeFavourite(eventId) {
  if (useMock()) return mock.removeFavourite(eventId);
  const { data } = await client.delete(`/events/${eventId}/favourite`);
  return data;
}

// GET /my/favourites -> { upcoming: [events], past: [events] }
export async function getMyFavourites() {
  if (useMock()) return mock.getMyFavourites();
  const { data } = await client.get('/my/favourites');
  return { upcoming: data.upcoming || [], past: data.past || [] };
}

// GET /my/reminders -> [{ eventId, title, startAt, offsets }]
export async function getMyReminders() {
  if (useMock()) return mock.getMyReminders();
  const { data } = await client.get('/my/reminders');
  return Array.isArray(data) ? data : data.reminders || [];
}

// PUT /events/:id/reminders { offsets } -> { offsets }. 400 INVALID_REMINDER if a time has passed.
export async function setEventReminders(eventId, offsets) {
  if (useMock()) return mock.setReminders(eventId, offsets);
  const { data } = await client.put(`/events/${eventId}/reminders`, { offsets });
  return data;
}
