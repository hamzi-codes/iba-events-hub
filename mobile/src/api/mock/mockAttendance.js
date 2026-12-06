import { ApiError } from '../ApiError';
import { getCurrentUser } from './mockAuth';
import { events, getAllUsers, registrations } from './mockData';
import { delay } from './mockUtils';

// Mock attendance and certificates (Sprint 2 doc 7.6).

const fail = (status, code, message) => new ApiError({ status, code, message });
const finalised = new Set();
const pending = new Map(); // eventId -> certificates still to send
const certificates = []; // { userId, eventId, certificateNo, issuedAt }

async function loadOwn(id) {
  const user = await getCurrentUser();
  const ev = events.find((e) => e.id === id);
  if (!ev) throw fail(404, 'NOT_FOUND', 'This event could not be found.');
  const allowed =
    user.roles.includes('admin') || user.affiliations.some((a) => a.organisationId === ev.organisationId && a.type === 'organiser');
  if (!allowed) throw fail(403, 'FORBIDDEN', 'You do not have permission to do that.');
  if (!ev.attendanceEnabled) throw fail(400, 'ATTENDANCE_NOT_ENABLED', 'Attendance was not switched on for this event.');
  if (ev.status !== 'APPROVED') throw fail(409, 'INVALID_STATUS', 'Attendance is only taken for approved events.');
  if (new Date(ev.startAt) > new Date()) throw fail(400, 'EVENT_NOT_STARTED', 'This event has not started yet.');
  return ev;
}

function sheet(ev) {
  const people = getAllUsers();
  const students = registrations
    .filter((r) => r.eventId === ev.id && r.status === 'ACTIVE')
    .map((r) => ({ r, u: people.find((p) => p.id === r.userId) }))
    .filter(({ u }) => u)
    .map(({ r, u }) => ({ userId: u.id, fullName: u.fullName, email: u.email, attended: Boolean(r.attended) }));
  return {
    attendanceEnabled: true,
    started: true,
    finalised: finalised.has(ev.id),
    registeredCount: students.length,
    presentCount: students.filter((s) => s.attended).length,
    students,
  };
}

export async function getAttendance(id) {
  await delay();
  return sheet(await loadOwn(id));
}

export async function saveAttendance(id, presentUserIds) {
  await delay(300);
  const ev = await loadOwn(id);
  if (finalised.has(id)) throw fail(409, 'ALREADY_FINALISED', 'Attendance is already finished.');
  registrations.forEach((r) => {
    if (r.eventId === id && r.status === 'ACTIVE') r.attended = presentUserIds.includes(r.userId);
  });
  return sheet(ev);
}

function sendBatch(id) {
  const queue = pending.get(id) || [];
  const batch = queue.splice(0, 20);
  batch.forEach((c) => certificates.push(c));
  return { sent: batch.length, failed: 0, pending: queue.length };
}

export async function finaliseAttendance(id) {
  await delay(400);
  const ev = await loadOwn(id);
  if (finalised.has(id)) throw fail(409, 'ALREADY_FINALISED', 'Attendance is already finished.');
  finalised.add(id);
  const present = registrations.filter((r) => r.eventId === id && r.status === 'ACTIVE' && r.attended);
  const issuedAt = new Date().toISOString();
  pending.set(
    id,
    present.map((r, i) => ({ userId: r.userId, eventId: id, certificateNo: `IBA-EH-${issuedAt.slice(0, 7).replace('-', '')}${String(i + 1).padStart(6, '0')}`, issuedAt }))
  );
  return { presentCount: present.length, certificates: sendBatch(ev.id) };
}

export async function sendRemaining(id) {
  await delay(300);
  await loadOwn(id);
  if (!finalised.has(id)) throw fail(400, 'VALIDATION_ERROR', 'Finish attendance before sending certificates.');
  return sendBatch(id);
}

export async function getMyCertificates() {
  await delay(250);
  const user = await getCurrentUser();
  return certificates
    .filter((c) => c.userId === user.id)
    .map((c) => {
      const ev = events.find((e) => e.id === c.eventId);
      return { eventId: c.eventId, title: ev.title, organisationName: null, eventDate: ev.startAt, certificateNo: c.certificateNo, issuedAt: c.issuedAt };
    });
}
