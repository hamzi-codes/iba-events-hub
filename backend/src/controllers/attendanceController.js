const mongoose = require('mongoose');
const { Event, Registration, Certificate } = require('../models');
const { ApiError } = require('../middleware/errorHandler');
const { hasAffiliation } = require('../middleware/roles');
const { EVENT_POPULATE } = require('../utils/serializers');
const { sendCertificateEmail } = require('../services/notify');
const { certificateNo, buildCertificatePdf } = require('../services/certificate');

const BATCH = 20; // emails per call, because a serverless request is short
const CLAIM_MS = 2 * 60 * 1000; // another call leaves a certificate alone for this long
const NOT_FOUND = () => new ApiError(404, 'NOT_FOUND', 'This event could not be found.');
const FORBIDDEN = () => new ApiError(403, 'FORBIDDEN', 'Only an organiser of this event can do that.');

// Only an organiser of the event's organisation (D20).
async function loadOwnEvent(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw NOT_FOUND();
  const event = await Event.findById(req.params.id).populate(EVENT_POPULATE);
  if (!event) throw NOT_FOUND();
  if (!hasAffiliation(req.user, event.organisationId._id, 'organiser')) throw FORBIDDEN();
  return event;
}

// The sheet only exists for approved events that switched attendance on and have started.
function requireSheet(event) {
  if (!event.attendanceEnabled) {
    throw new ApiError(400, 'ATTENDANCE_NOT_ENABLED', 'Attendance was not switched on for this event.');
  }
  if (event.status !== 'APPROVED') {
    throw new ApiError(409, 'INVALID_STATUS', 'Attendance is only taken for approved events.');
  }
  if (event.startAt > new Date()) {
    throw new ApiError(400, 'EVENT_NOT_STARTED', 'This event has not started yet.');
  }
}

async function sheet(event) {
  const regs = await Registration.find({ eventId: event._id, status: 'ACTIVE' })
    .sort({ registeredAt: 1, _id: 1 })
    .populate('userId', 'fullName email');
  const students = regs.filter((r) => r.userId).map((r) => ({
    userId: String(r.userId._id),
    fullName: r.userId.fullName,
    email: r.userId.email,
    attended: r.attended,
  }));
  return {
    attendanceEnabled: event.attendanceEnabled,
    started: event.startAt <= new Date(),
    finalised: Boolean(event.attendanceFinalised),
    registeredCount: students.length,
    presentCount: students.filter((s) => s.attended).length,
    students,
  };
}

// GET /events/:id/attendance (FR-ATT-02, 03)
async function getAttendance(req, res) {
  const event = await loadOwnEvent(req);
  requireSheet(event);
  res.json(await sheet(event));
}

// PUT /events/:id/attendance { presentUserIds } (FR-ATT-02). Only touches people on the list.
async function saveAttendance(req, res) {
  const event = await loadOwnEvent(req);
  requireSheet(event);
  if (event.attendanceFinalised) {
    throw new ApiError(409, 'ALREADY_FINALISED', 'Attendance is already finished.');
  }
  const ids = req.body && req.body.presentUserIds;
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== 'string' || !mongoose.isValidObjectId(id))) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Send presentUserIds as a list of student ids.', {
      presentUserIds: 'Send a list of student ids.',
    });
  }
  const now = new Date();
  const active = { eventId: event._id, status: 'ACTIVE' };
  await Registration.updateMany(
    { ...active, userId: { $in: ids } },
    { $set: { attended: true, attendanceMarkedAt: now, attendanceMarkedBy: req.user._id } }
  );
  await Registration.updateMany(
    { ...active, userId: { $nin: ids } },
    { $set: { attended: false, attendanceMarkedAt: now, attendanceMarkedBy: req.user._id } }
  );
  res.json(await sheet(event));
}

// Sends one batch of certificate emails. Returns { sent, failed, pending }.
async function sendBatch(event) {
  const organisationName = event.organisationId.name;
  let todo = await Certificate.find({ eventId: event._id, emailStatus: 'PENDING' }).sort({ _id: 1 }).limit(BATCH);
  if (todo.length === 0) {
    // Nothing waiting: try the ones that failed before.
    todo = await Certificate.find({ eventId: event._id, emailStatus: 'FAILED' }).sort({ _id: 1 }).limit(BATCH);
  }
  let sent = 0;
  let failed = 0;
  for (const cert of todo) {
    // Claim it, so a second call at the same time skips it.
    const claimed = await Certificate.findOneAndUpdate(
      {
        _id: cert._id,
        emailStatus: { $ne: 'SENT' },
        $or: [{ attemptingAt: null }, { attemptingAt: { $lt: new Date(Date.now() - CLAIM_MS) } }],
      },
      { $set: { attemptingAt: new Date() } }
    );
    if (!claimed) continue;
    let ok = false;
    try {
      const user = await mongoose.model('User').findById(cert.userId).lean();
      const pdf = await buildCertificatePdf({
        studentName: user.fullName,
        event,
        organisationName,
        certificateNo: cert.certificateNo,
      });
      ok = await sendCertificateEmail(user, event, pdf, cert.certificateNo);
    } catch (err) {
      console.error('certificate failed:', err.message);
    }
    await Certificate.updateOne({ _id: cert._id }, { $set: { emailStatus: ok ? 'SENT' : 'FAILED', attemptingAt: null } });
    if (ok) sent += 1;
    else failed += 1;
  }
  const pending = await Certificate.countDocuments({ eventId: event._id, emailStatus: 'PENDING' });
  return { sent, failed, pending };
}

// POST /events/:id/attendance/finalise (FR-CRT-01). Locks the sheet, makes the certificates
// and sends the first batch.
async function finalise(req, res) {
  const event = await loadOwnEvent(req);
  requireSheet(event);
  // One atomic update, so a double tap cannot finish twice.
  const locked = await Event.findOneAndUpdate(
    { _id: event._id, attendanceFinalised: { $ne: true } },
    { $set: { attendanceFinalised: true, attendanceFinalisedAt: new Date() } }
  );
  if (!locked) throw new ApiError(409, 'ALREADY_FINALISED', 'Attendance is already finished.');

  const present = await Registration.find({ eventId: event._id, status: 'ACTIVE', attended: true }).lean();
  const issuedAt = new Date();
  for (const reg of present) {
    const _id = new mongoose.Types.ObjectId();
    await Certificate.updateOne(
      { eventId: event._id, userId: reg.userId },
      { $setOnInsert: { _id, eventId: event._id, userId: reg.userId, certificateNo: certificateNo(issuedAt, _id), issuedAt } },
      { upsert: true }
    );
  }
  const certificates = await sendBatch(event);
  res.json({ presentCount: present.length, certificates });
}

// POST /events/:id/certificates/send. The next batch of up to 20.
async function sendRemaining(req, res) {
  const event = await loadOwnEvent(req);
  if (!event.attendanceFinalised) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Finish attendance before sending certificates.');
  }
  res.json(await sendBatch(event));
}

// GET /my/certificates (FR-CRT-02)
async function myCertificates(req, res) {
  const certs = await Certificate.find({ userId: req.user._id })
    .sort({ issuedAt: -1, _id: -1 })
    .populate({ path: 'eventId', populate: EVENT_POPULATE });
  res.json(
    certs
      .filter((c) => c.eventId)
      .map((c) => ({
        eventId: String(c.eventId._id),
        title: c.eventId.title,
        organisationName: c.eventId.organisationId ? c.eventId.organisationId.name : null,
        eventDate: c.eventId.startAt.toISOString(),
        certificateNo: c.certificateNo,
        issuedAt: c.issuedAt.toISOString(),
      }))
  );
}

// GET /my/certificates/:eventId/pdf. Private to the owner: another student's gets a 404.
async function myCertificatePdf(req, res) {
  if (!mongoose.isValidObjectId(req.params.eventId)) throw NOT_FOUND();
  const cert = await Certificate.findOne({ userId: req.user._id, eventId: req.params.eventId }).populate({
    path: 'eventId',
    populate: EVENT_POPULATE,
  });
  if (!cert || !cert.eventId) throw new ApiError(404, 'NOT_FOUND', 'We could not find that certificate.');
  const pdf = await buildCertificatePdf({
    studentName: req.user.fullName,
    event: cert.eventId,
    organisationName: cert.eventId.organisationId ? cert.eventId.organisationId.name : '',
    certificateNo: cert.certificateNo,
  });
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `inline; filename="certificate-${cert.certificateNo}.pdf"`,
  });
  res.send(pdf);
}

module.exports = { getAttendance, saveAttendance, finalise, sendRemaining, myCertificates, myCertificatePdf };
