// Tester accounts and data for the team's hands-on testing of the deployed app.
// Used by: npm run seed -- --reset --demo-data --testers
//
// Each tester gets four logins (student, organiser, approver, admin) and one organisation of their own,
// with events in every state, so four people can test at the same time without touching each other's data.
// Safe to repeat: events are matched by title, the rest is upserted.

const mongoose = require('mongoose');
const { User, Event, EventHistory, Registration, Certificate, Favourite, Reminder, Follow, Notification } = require('../models');
const { certificateNo } = require('../services/certificate');

const D = '@iba.edu.pk';

// One organisation and one venue per tester, so their events never clash with each other.
const TESTERS = [
  { key: 'usman', name: 'Usman Hussain', org: 'Public Speaking Society', short: 'Public Speaking', venue: 'Auditorium 1', category: 'society' },
  { key: 'umer', name: 'Muhammad Umer', org: 'SESS', short: 'SESS', venue: 'Seminar Room 2', category: 'school' },
  { key: 'daniyaal', name: 'Daniyaal Bokhari', org: 'OSSIE', short: 'OSSIE', venue: 'Room B-12', category: 'department' },
  { key: 'ali', name: 'Ali Hamza', org: 'Dramatics Society', short: 'Dramatics', venue: 'Lab 3', category: 'society' },
];

// Event types that exist for each kind of organisation (settings.eventTypes).
const TYPES = {
  society: { session: 'Session', workshop: 'Workshop', talk: 'Guest Speaker Session' },
  school: { session: 'Faculty Talk', workshop: 'Training Bootcamp', talk: 'Faculty Research Presentation' },
  department: { session: 'Session', workshop: 'Workshop', talk: 'Interview' },
};

const email = (t, role) => `${t.key}.${role}.test${D}`;

// The login accounts, in the shape seed.js uses for ACCOUNTS.
function testerAccounts() {
  const org = (name, type) => ({ name, type });
  const list = [];
  for (const t of TESTERS) {
    list.push({ email: email(t, 'student'), fullName: t.name, roles: ['student'], links: [] });
    list.push({ email: email(t, 'organiser'), fullName: `${t.name} (Organiser)`, roles: ['student', 'organiser'], links: [org(t.org, 'organiser')] });
    list.push({ email: email(t, 'approver'), fullName: `${t.name} (Approver)`, roles: ['student', 'approver'], links: [org(t.org, 'approver')] });
    list.push({ email: email(t, 'admin'), fullName: `${t.name} (Admin)`, roles: ['student', 'admin'], links: [] });
  }
  return list;
}

// The events of one tester. Times are relative to the moment the seed runs.
function eventDefs(t, ctx) {
  const { pkt, hoursAgo, O, A, others } = ctx;
  const ty = TYPES[t.category];
  const step = (from, to, by, role, comment = '') => ({ from, to, by, role, comment });
  const approved = [step(null, 'PENDING', O, 'organiser'), step('PENDING', 'APPROVED', A, 'approver')];
  const pending = [step(null, 'PENDING', O, 'organiser')];
  const base = { eventType: ty.session, venue: t.venue, org: t.org };
  const speaker = { speakerName: 'Dr. Sana Malik', speakerDesignation: 'Guest speaker' };
  const p = (s) => `${t.short}: ${s}`;

  return [
    { key: 'open', title: p('Open Session'), ...base, start: pkt(3, 10), end: pkt(3, 12), capacity: 30, reg: true, categories: ['tech'], status: 'APPROVED', history: approved, description: 'A normal approved event with seats left. Register, cancel and register again.', regs: { active: [ctx.S, others[0], others[1]] } },
    { key: 'last', title: p('Last Seats Workshop'), ...base, eventType: ty.workshop, start: pkt(5, 10), end: pkt(5, 12), capacity: 4, reg: true, categories: ['career'], status: 'APPROVED', history: approved, description: 'Only one seat is left. Take it and watch the event become full.', regs: { active: [others[0], others[1], others[2]] } },
    { key: 'full', title: p('Full House Talk'), ...base, eventType: ty.talk, ...speaker, start: pkt(7, 10), end: pkt(7, 12), capacity: 3, reg: true, categories: ['business'], status: 'APPROVED', history: approved, description: 'Every seat is taken, so the Register button is off.', regs: { active: [ctx.general, others[0], others[1]] } },
    { key: 'walkin', title: p('Walk-in Event'), ...base, start: pkt(9, 10), end: pkt(9, 12), capacity: 100, reg: false, categories: ['cultural'], status: 'APPROVED', history: approved, description: 'No registration is needed for this event, so there is no Register button.', regs: { active: [] } },
    { key: 'pend1', title: p('Pending 1 (approve me)'), ...base, start: pkt(12, 10), end: pkt(12, 12), capacity: 40, reg: true, categories: ['tech'], status: 'PENDING', history: pending, description: 'Waiting for the approver. Try Approve on this one.', regs: { active: [] } },
    { key: 'pend2', title: p('Pending 2 (request changes)'), ...base, start: pkt(13, 10), end: pkt(13, 12), capacity: 40, reg: true, categories: ['academic'], status: 'PENDING', history: pending, description: 'Waiting for the approver. Try Request changes on this one.', regs: { active: [] } },
    { key: 'pend3', title: p('Pending 3 (reject me)'), ...base, start: pkt(14, 10), end: pkt(14, 12), capacity: 40, reg: false, categories: ['sports'], status: 'PENDING', history: pending, description: 'Waiting for the approver. Try Reject on this one.', regs: { active: [] } },
    {
      key: 'changes', title: p('Needs Changes'), ...base, start: pkt(15, 10), end: pkt(15, 12), capacity: 40, reg: true, categories: ['career'], status: 'CHANGES_REQUESTED',
      history: [...pending, step('PENDING', 'CHANGES_REQUESTED', A, 'approver', 'Please add the speaker name to the description and confirm the capacity.')],
      description: 'The approver asked for changes. Edit it and submit it again.', regs: { active: [] },
    },
    {
      key: 'rejected', title: p('Rejected Idea'), ...base, start: pkt(16, 10), end: pkt(16, 12), capacity: 40, reg: false, categories: ['social-impact'], status: 'REJECTED',
      history: [...pending, step('PENDING', 'REJECTED', A, 'approver', 'This date clashes with the exams. Please choose another week.')],
      description: 'The approver rejected this event. Read the reason, then duplicate it.', regs: { active: [] },
    },
    { key: 'draft', title: p('Draft Idea'), org: t.org, eventType: ty.session, status: 'DRAFT', history: [], categories: ['tech'], capacity: 40, description: 'A draft that is not finished. Edit it, submit it, or delete it.', regs: { active: [] } },
    {
      key: 'attend', title: p('Attendance Practice'), ...base, start: hoursAgo(3), end: hoursAgo(2), capacity: 40, reg: true, attendance: true, categories: ['academic'], status: 'APPROVED', history: approved,
      description: 'Already started, with attendance switched on. Mark who came, then finish to send certificates.', regs: { active: [ctx.S, others[0], others[1], others[2]] },
    },
    {
      key: 'finished', title: p('Finished Event'), ...base, start: pkt(-4, 10), end: pkt(-4, 12), capacity: 40, reg: true, attendance: true, finalised: true, categories: ['cultural'], status: 'APPROVED', history: approved,
      description: 'A past event with attendance finished. The student has a certificate for it.', regs: { active: [ctx.S, others[0], others[1]], present: [ctx.S, others[0]] },
    },
    {
      key: 'cancelled', title: p('Cancelled Event'), ...base, start: pkt(10, 10), end: pkt(10, 12), capacity: 40, reg: true, categories: ['sports'], status: 'CANCELLED', cancelledAfterApproval: true,
      cancellationReason: 'The speaker is unavailable on this date.',
      history: [...approved, step('APPROVED', 'CANCELLED', O, 'organiser', 'The speaker is unavailable on this date.')],
      description: 'The organiser cancelled this event after it was approved. The student had registered.', regs: { active: [ctx.S] },
    },
  ];
}

async function seedTesters({ orgs, venues, pkt }) {
  const hoursAgo = (h) => new Date(Date.now() - h * 3600000);
  const get = (e) => User.findOne({ email: e });
  const general = [await get(`student.test${D}`), await get(`student2.test${D}`), await get(`student3.test${D}`), await get(`student4.test${D}`)];
  const [g1, g2, g3, g4] = general;
  let created = 0;

  for (const t of TESTERS) {
    const S = await get(email(t, 'student'));
    const O = await get(email(t, 'organiser'));
    const A = await get(email(t, 'approver'));
    const organisationId = orgs[t.org]._id;
    const defs = eventDefs(t, { pkt, hoursAgo, O, A, S, general: g1, others: [g2, g3, g4] });
    const ev = {};

    for (const d of defs) {
      let event = await Event.findOne({ title: d.title, organisationId });
      if (!event) {
        event = await Event.create({
          organisationId,
          createdBy: O._id,
          title: d.title,
          description: d.description,
          eventType: d.eventType,
          startAt: d.start || null,
          endAt: d.end || null,
          venueId: d.venue ? venues[d.venue]._id : null,
          capacity: d.capacity,
          registrationRequired: Boolean(d.reg),
          attendanceEnabled: Boolean(d.attendance),
          attendanceFinalised: Boolean(d.finalised),
          attendanceFinalisedAt: d.finalised ? hoursAgo(90) : null,
          eventCategories: d.categories || [],
          speakerName: d.speakerName || '',
          speakerDesignation: d.speakerDesignation || '',
          status: d.status,
          cancelledAfterApproval: Boolean(d.cancelledAfterApproval),
          cancellationReason: d.cancellationReason || null,
        });
        for (const h of d.history) {
          await EventHistory.create({ eventId: event._id, fromStatus: h.from, toStatus: h.to, actorId: h.by._id, actorRole: h.role, comment: h.comment });
        }
        created += 1;
      }
      ev[d.key] = event;

      // registrations (upserted, so a repeat run adds nothing new)
      const present = (d.regs.present || []).map((u) => String(u._id));
      for (const user of d.regs.active) {
        await Registration.updateOne(
          { eventId: event._id, userId: user._id },
          { $setOnInsert: { status: 'ACTIVE', attended: present.includes(String(user._id)) } },
          { upsert: true }
        );
      }
    }

    // certificates for the finished event
    const finished = ev.finished;
    for (const user of [S, g2].filter(Boolean)) {
      const attended = await Registration.findOne({ eventId: finished._id, userId: user._id, attended: true });
      if (!attended || (await Certificate.findOne({ eventId: finished._id, userId: user._id }))) continue;
      const _id = new mongoose.Types.ObjectId();
      const issuedAt = hoursAgo(90);
      await Certificate.create({ _id, eventId: finished._id, userId: user._id, certificateNo: certificateNo(issuedAt, _id), issuedAt, emailStatus: 'SENT' });
    }

    // follows, favourites, reminders for the tester's student account
    await Follow.updateOne({ userId: S._id, organisationId }, { $setOnInsert: { userId: S._id, organisationId } }, { upsert: true });
    for (const e of [ev.open, ev.walkin]) {
      await Favourite.updateOne({ userId: S._id, eventId: e._id }, { $setOnInsert: { userId: S._id, eventId: e._id } }, { upsert: true });
    }
    await Reminder.updateOne(
      { userId: S._id, eventId: ev.open._id, offsetMinutes: 60 },
      { $setOnInsert: { userId: S._id, eventId: ev.open._id, offsetMinutes: 60 } },
      { upsert: true }
    );

    // alerts: some read, some unread
    const alert = async (user, type, title, body, event, hours, read) => {
      await Notification.updateOne(
        { userId: user._id, type, title, eventId: event._id },
        { $setOnInsert: { body, createdAt: hoursAgo(hours), readAt: read ? hoursAgo(Math.max(hours - 1, 0)) : null } },
        { upsert: true }
      );
    };
    await alert(S, 'NEW_EVENT', `New event: ${ev.open.title}`, `${t.org} added ${ev.open.title}.`, ev.open, 5, false);
    await alert(S, 'REGISTRATION_CONFIRMED', `You are registered: ${ev.open.title}`, `See you at ${ev.open.title}.`, ev.open, 30, true);
    await alert(S, 'CERTIFICATE', `Your certificate: ${ev.finished.title}`, 'Your certificate is ready in My events.', ev.finished, 50, true);
    await alert(S, 'CANCELLED', `Event cancelled: ${ev.cancelled.title}`, 'The speaker is unavailable on this date.', ev.cancelled, 8, false);
    await alert(O, 'DECISION_APPROVED', `Approved: ${ev.open.title}`, 'Your event was approved.', ev.open, 70, true);
    await alert(O, 'DECISION_CHANGES', `Changes requested: ${ev.changes.title}`, 'Please add the speaker name to the description and confirm the capacity.', ev.changes, 12, false);
    await alert(O, 'DECISION_REJECTED', `Rejected: ${ev.rejected.title}`, 'This date clashes with the exams. Please choose another week.', ev.rejected, 20, false);
    for (const e of [ev.pend1, ev.pend2, ev.pend3]) {
      await alert(A, 'APPROVER_ALERT', `New event waiting: ${e.title}`, `${t.org} submitted an event.`, e, 3, false);
    }
  }

  // registeredCount must match the ACTIVE registrations (doc 6.2)
  const counts = await Registration.aggregate([{ $match: { status: 'ACTIVE' } }, { $group: { _id: '$eventId', n: { $sum: 1 } } }]);
  for (const c of counts) await Event.updateOne({ _id: c._id }, { $set: { registeredCount: c.n } });

  console.log(`Tester events created this run: ${created} (existing ones were skipped)`);
}

module.exports = { TESTERS, testerAccounts, seedTesters };
