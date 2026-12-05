import { mockEnabled } from '../config';
import client from './client';
import * as mock from './mock/mockAttendance';

// Attendance and certificates (Sprint 2 doc 7.6). Mocks answer from mockAttendance.js.

const useMock = () => mockEnabled('attendance');

// GET /events/:id/attendance -> { finalised, started, registeredCount, presentCount, students: [{ userId, fullName, email, attended }] }
export async function getAttendance(eventId) {
  if (useMock()) return mock.getAttendance(eventId);
  const { data } = await client.get(`/events/${eventId}/attendance`);
  return data;
}

// PUT /events/:id/attendance { presentUserIds } saves the whole sheet.
export async function saveAttendance(eventId, presentUserIds) {
  if (useMock()) return mock.saveAttendance(eventId, presentUserIds);
  const { data } = await client.put(`/events/${eventId}/attendance`, { presentUserIds });
  return data;
}

// POST /events/:id/attendance/finalise -> { presentCount, certificates: { sent, failed, pending } }
export async function finaliseAttendance(eventId) {
  if (useMock()) return mock.finaliseAttendance(eventId);
  const { data } = await client.post(`/events/${eventId}/attendance/finalise`);
  return data;
}

// POST /events/:id/certificates/send -> { sent, failed, pending }. The next batch of up to 20.
export async function sendRemainingCertificates(eventId) {
  if (useMock()) return mock.sendRemaining(eventId);
  const { data } = await client.post(`/events/${eventId}/certificates/send`);
  return data;
}

// GET /my/certificates -> [{ eventId, title, organisationName, eventDate, certificateNo, issuedAt }]
export async function getMyCertificates() {
  if (useMock()) return mock.getMyCertificates();
  const { data } = await client.get('/my/certificates');
  return Array.isArray(data) ? data : data.certificates || [];
}
