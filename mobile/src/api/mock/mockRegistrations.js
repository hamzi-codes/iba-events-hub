import { ApiError } from '../ApiError';
import { getAllUsers, getCurrentUser } from './mockAuth';
import {
  canSeeEvent,
  events,
  findRegistration,
  registeredCountFor,
  registrations,
  seatsLeftFor,
  toEventObject,
} from './mockData';
import { delay } from './mockUtils';
import { isUpcoming } from '../../utils/dates';

// Mock versions of the registration endpoints (Sprint 2 doc 7.3).

const fail = (status, code, message) => new ApiError({ status, code, message });
const notFound = () => fail(404, 'NOT_FOUND', 'This event could not be found.');

async function visibleEvent(id) {
  const user = await getCurrentUser();
  const ev = events.find((item) => item.id === id);
  if (!ev || !canSeeEvent(user, ev)) throw notFound();
  return { user, ev };
}

const shape = (r) => ({ status: r.status, registeredAt: r.registeredAt });

// POST /events/:id/register
export async function register(id) {
  await delay();
  const { user, ev } = await visibleEvent(id);
  if (ev.status !== 'APPROVED') throw fail(409, 'INVALID_STATUS', 'This event is not open for registration.');
  if (!ev.registrationRequired) throw fail(400, 'REGISTRATION_NOT_REQUIRED', 'This event does not need registration.');
  if (new Date(ev.startAt) <= new Date()) throw fail(400, 'EVENT_ALREADY_STARTED', 'This event has already started.');
  const existing = findRegistration(id, user.id);
  if (existing && existing.status === 'ACTIVE') throw fail(409, 'ALREADY_REGISTERED', 'You are already registered for this event.');
  if (ev.capacity != null && registeredCountFor(id) >= ev.capacity) throw fail(409, 'EVENT_FULL', 'This event is full.');
  let registration = existing;
  if (registration) {
    Object.assign(registration, { status: 'ACTIVE', registeredAt: new Date().toISOString(), cancelledAt: null });
  } else {
    registration = { eventId: id, userId: user.id, status: 'ACTIVE', registeredAt: new Date().toISOString(), cancelledAt: null };
    registrations.push(registration);
  }
  return { registration: shape(registration), registeredCount: registeredCountFor(id), seatsLeft: seatsLeftFor(ev) };
}

// DELETE /events/:id/register
export async function cancelRegistration(id) {
  await delay();
  const { user, ev } = await visibleEvent(id);
  if (new Date(ev.startAt) <= new Date()) throw fail(400, 'EVENT_ALREADY_STARTED', 'This event has already started.');
  const existing = findRegistration(id, user.id);
  if (!existing || existing.status !== 'ACTIVE') throw fail(409, 'NOT_REGISTERED', 'You are not registered for this event.');
  Object.assign(existing, { status: 'CANCELLED', cancelledAt: new Date().toISOString() });
  return { registeredCount: registeredCountFor(id), seatsLeft: seatsLeftFor(ev) };
}

// GET /my/registrations?when=upcoming|past
export async function getMyRegistrations({ when = 'upcoming' } = {}) {
  await delay();
  const user = await getCurrentUser();
  const wantUpcoming = when !== 'past';
  return registrations
    .filter((r) => r.userId === user.id)
    .map((r) => ({ r, ev: events.find((e) => e.id === r.eventId) }))
    .filter(({ ev }) => ev && isUpcoming(ev.endAt) === wantUpcoming)
    .sort((a, b) =>
      wantUpcoming ? new Date(a.ev.startAt) - new Date(b.ev.startAt) : new Date(b.ev.startAt) - new Date(a.ev.startAt)
    )
    .map(({ r, ev }) => ({ registration: shape(r), event: toEventObject(ev, { userId: user.id }) }));
}

// GET /events/:id/registrations?search=
export async function getEventRegistrations(id, { search } = {}) {
  await delay();
  const user = await getCurrentUser();
  const ev = events.find((item) => item.id === id);
  if (!ev) throw notFound();
  const allowed =
    user.roles.includes('admin') || user.affiliations.some((a) => a.organisationId === ev.organisationId && a.type === 'organiser');
  if (!allowed) throw fail(403, 'FORBIDDEN', 'You do not have permission to do that.');
  const term = (search || '').trim().toLowerCase();
  const people = getAllUsers();
  const items = registrations
    .filter((r) => r.eventId === id && r.status === 'ACTIVE')
    .map((r) => ({ r, u: people.find((p) => p.id === r.userId) }))
    .filter(({ u }) => u && (!term || u.fullName.toLowerCase().includes(term)))
    .sort((a, b) => new Date(a.r.registeredAt) - new Date(b.r.registeredAt))
    .map(({ r, u }) => ({ userId: u.id, fullName: u.fullName, email: u.email, registeredAt: r.registeredAt, attended: Boolean(r.attended) }));
  return { total: registeredCountFor(id), capacity: ev.capacity, items };
}
