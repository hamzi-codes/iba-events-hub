import { ApiError } from '../ApiError';
import { getCurrentUser } from './mockAuth';
import { canSeeEvent, events, favourites, reminders, toEventObject } from './mockData';
import { delay } from './mockUtils';
import { isUpcoming } from '../../utils/dates';

// Mock versions of favourites and reminders (Sprint 2 doc 7.4).

const fail = (status, code, message) => new ApiError({ status, code, message });
const notFound = () => fail(404, 'NOT_FOUND', 'This event could not be found.');

async function visible(id) {
  const user = await getCurrentUser();
  const ev = events.find((item) => item.id === id);
  if (!ev || !canSeeEvent(user, ev)) throw notFound();
  return { user, ev };
}

export async function addFavourite(id) {
  await delay(150);
  const { user } = await visible(id);
  favourites.add(`${user.id}|${id}`);
  return { isFavourite: true };
}

export async function removeFavourite(id) {
  await delay(150);
  const user = await getCurrentUser();
  favourites.delete(`${user.id}|${id}`);
  return { isFavourite: false };
}

// GET /my/favourites -> { upcoming, past }
export async function getMyFavourites() {
  await delay(250);
  const user = await getCurrentUser();
  const mine = events
    .filter((ev) => favourites.has(`${user.id}|${ev.id}`) && canSeeEvent(user, ev))
    .sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
  const shape = (ev) => toEventObject(ev, { userId: user.id });
  return {
    upcoming: mine.filter((ev) => isUpcoming(ev.endAt)).map(shape),
    past: mine.filter((ev) => !isUpcoming(ev.endAt)).reverse().map(shape),
  };
}

// GET /my/reminders -> [{ eventId, title, startAt, offsets }]
export async function getMyReminders() {
  await delay(150);
  const user = await getCurrentUser();
  return events
    .filter((ev) => ev.status === 'APPROVED' && new Date(ev.startAt) > new Date())
    .map((ev) => ({
      eventId: ev.id,
      title: ev.title,
      startAt: ev.startAt,
      offsets: reminders.filter((r) => r.userId === user.id && r.eventId === ev.id).map((r) => r.offsetMinutes).sort((a, b) => a - b),
    }))
    .filter((r) => r.offsets.length > 0);
}

// PUT /events/:id/reminders { offsets }
export async function setReminders(id, offsets) {
  await delay(200);
  const { user, ev } = await visible(id);
  const allowed = [15, 60, 1440];
  if (!Array.isArray(offsets) || offsets.length > 3 || offsets.some((o) => !allowed.includes(o)) || new Set(offsets).size !== offsets.length) {
    throw new ApiError({ status: 400, code: 'VALIDATION_ERROR', message: 'Choose up to 3 reminder times.', fields: { offsets: 'Use up to 3 of 15, 60 and 1440.' } });
  }
  if (offsets.some((o) => new Date(ev.startAt).getTime() - o * 60000 <= Date.now())) {
    throw fail(400, 'INVALID_REMINDER', 'That reminder time has already passed.');
  }
  for (let i = reminders.length - 1; i >= 0; i -= 1) {
    if (reminders[i].userId === user.id && reminders[i].eventId === id) reminders.splice(i, 1);
  }
  offsets.forEach((o) => reminders.push({ userId: user.id, eventId: id, offsetMinutes: o }));
  return { offsets: [...offsets].sort((a, b) => a - b) };
}
