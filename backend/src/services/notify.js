// Notification service (SB2-04, SB2-11, SB2-15, SB2-16; doc 6.4 and 6.6).
//
// These are the function names and arguments everyone calls. Every function is
// async, never throws and returns nothing useful (except sendCertificateEmail,
// which returns true or false). Call them AFTER the main action has succeeded.
//
// Rules (doc 6.4): one notification per user per event per key (for the keys
// that can only happen once per event), never notify a person about their own
// action, messages are private, wording comes from templates the admin can edit.

const mongoose = require('mongoose');
const { User, Organisation, Venue, Setting, Follow, Notification } = require('../models');
const { sendEmail } = require('./email');
const { formatDate, formatTime } = require('./eventRules');

const idOf = (v) => (v && (v._id || v.id)) || v;
const str = (v) => String(idOf(v));

// Default wording (doc 6.4). Admin edits live in settings.notificationTemplates.
const DEFAULT_TEMPLATES = {
  NEW_EVENT: {
    subject: 'New event: {title}',
    body: '{organisation} has a new event: {title} on {date} at {time}, {venue}.',
  },
  REGISTRATION_CONFIRMED: {
    subject: 'You are registered: {title}',
    body: 'You are registered for {title} on {date} at {time}, {venue}. See you there!',
  },
  DECISION_APPROVED: {
    subject: 'Your event was approved: {title}',
    body: '{title} is now visible to students. {comment}',
  },
  DECISION_REJECTED: { subject: 'Your event was rejected: {title}', body: 'Reason: {comment}' },
  DECISION_CHANGES: {
    subject: 'Changes requested: {title}',
    body: "Please update your event. Reviewer's note: {comment}",
  },
  CANCELLED: {
    subject: 'Event cancelled: {title}',
    body: '{title} on {date} has been cancelled. Reason: {reason}',
  },
  CERTIFICATE: {
    subject: 'Your certificate: {title}',
    body: 'Thank you for attending {title}. Your participation certificate is attached.',
  },
  APPROVER_ALERT: {
    subject: 'New event waiting: {title}',
    body: '{organisation} submitted {title} for approval.',
  },
  VERIFY_CODE: { subject: 'Your IBA Events Hub code', body: 'Your code is {code}. It is valid for 24 hours.' },
  RESET_CODE: { subject: 'Reset your password', body: 'Your reset code is {code}. It is valid for 30 minutes.' },
};

// NEW_EVENT, REGISTRATION_CONFIRMED, CANCELLED and CERTIFICATE happen at most once per
// event for one person. Decisions and approver alerts can repeat after a resubmission.
// The database enforces it (partial unique index on the Notification model), so two
// requests at the same moment cannot create two notices.

async function getTemplates() {
  let custom = {};
  try {
    const settings = await Setting.findOne().lean();
    custom = (settings && settings.notificationTemplates) || {};
  } catch {
    // fall back to the defaults
  }
  const out = {};
  for (const key of Object.keys(DEFAULT_TEMPLATES)) {
    const c = custom[key] || {};
    out[key] = {
      subject: typeof c.subject === 'string' && c.subject.trim() ? c.subject : DEFAULT_TEMPLATES[key].subject,
      body: typeof c.body === 'string' && c.body.trim() ? c.body : DEFAULT_TEMPLATES[key].body,
    };
  }
  return out;
}

// Replaces {placeholders}. Unknown or empty ones disappear, and spare spaces are tidied.
function render(template, vars) {
  return String(template)
    .replace(/\{(\w+)\}/g, (m, name) => (vars[name] == null ? '' : String(vars[name])))
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ +([.,])/g, '$1')
    .trim();
}

// The values behind the placeholders, for one event.
async function eventVars(event, extra) {
  const e = event && event.title ? event : await require('../models').Event.findById(idOf(event)).lean();
  if (!e) return null;
  let organisation = '';
  const org = await Organisation.findById(idOf(e.organisationId)).select('name').lean();
  if (org) organisation = org.name;
  let venue = 'Online';
  if (!e.isOnline && e.venueId) {
    const v = await Venue.findById(idOf(e.venueId)).select('name').lean();
    venue = v ? v.name : '';
  }
  return {
    event: e,
    vars: {
      title: e.title,
      date: formatDate(new Date(e.startAt)),
      time: formatTime(new Date(e.startAt)),
      venue,
      organisation,
      comment: '',
      reason: '',
      ...extra,
    },
  };
}

// Sends one notice to one person.
//   inApp / email choose the channels. Dedupe uses the database (see above).
async function deliver({ user, key, templates, vars, eventId, inApp, email, attachments }) {
  const subject = render(templates[key].subject, vars);
  const body = render(templates[key].body, vars);
  if (inApp) {
    try {
      await Notification.create({ userId: user._id, type: key, title: subject, body, eventId: eventId || null });
    } catch (err) {
      if (err && err.code === 11000) return false; // already told them about this event
      throw err;
    }
  }
  if (email && user.email) {
    await sendEmail({ to: user.email, type: key, subject, text: body, attachments, userId: user._id, eventId: eventId || null });
  }
  return true;
}

// Runs deliver() for many people, a few at a time, never throwing.
async function deliverToMany(users, make) {
  const results = [];
  for (let i = 0; i < users.length; i += 10) {
    const chunk = users.slice(i, i + 10);
    // eslint-disable-next-line no-await-in-loop
    results.push(...(await Promise.allSettled(chunk.map((u) => make(u)))));
  }
  results.filter((r) => r.status === 'rejected').forEach((r) => console.error('notify delivery failed:', r.reason && r.reason.message));
}

// Event approved: followers of the organisation (not the creator), if their
// preferences allow. In-app and email. Called by the approve code.
async function notifyEventPublished(event) {
  try {
    const ctx = await eventVars(event);
    if (!ctx) return;
    const e = ctx.event;
    const follows = await Follow.find({ organisationId: e.organisationId }).select('userId').lean();
    const ids = follows.map((f) => f.userId).filter((id) => String(id) !== String(e.createdBy));
    if (!ids.length) return;
    const users = await User.find({ _id: { $in: ids }, isActive: true, isVerified: true }).lean();
    const templates = await getTemplates();
    await deliverToMany(users, (u) => {
      const prefs = u.notificationPrefs || {};
      const inApp = prefs.newEventInApp !== false;
      const email = prefs.newEventEmail !== false;
      if (!inApp && !email) return null;
      return deliver({ user: u, key: 'NEW_EVENT', templates, vars: ctx.vars, eventId: e._id, inApp, email });
    });
  } catch (err) {
    console.error('notifyEventPublished failed:', err.message);
  }
}

// Registration succeeded: the student. In-app and email, cannot be switched off.
async function notifyRegistrationConfirmed(userId, event) {
  try {
    const user = await User.findById(idOf(userId)).lean();
    const ctx = await eventVars(event);
    if (!user || !ctx) return;
    const templates = await getTemplates();
    await deliver({ user, key: 'REGISTRATION_CONFIRMED', templates, vars: ctx.vars, eventId: ctx.event._id, inApp: true, email: true });
  } catch (err) {
    console.error('notifyRegistrationConfirmed failed:', err.message);
  }
}

const DECISION_KEYS = {
  APPROVED: 'DECISION_APPROVED',
  REJECTED: 'DECISION_REJECTED',
  CHANGES_REQUESTED: 'DECISION_CHANGES',
};

// An authority decided: the event's creator. decision is 'APPROVED', 'REJECTED'
// or 'CHANGES_REQUESTED'. In-app and email, cannot be switched off.
async function notifyDecision(event, decision, comment) {
  try {
    const key = DECISION_KEYS[decision];
    if (!key) return;
    const ctx = await eventVars(event, { comment: comment || '' });
    if (!ctx) return;
    const creator = await User.findById(idOf(ctx.event.createdBy)).lean();
    if (!creator) return;
    const templates = await getTemplates();
    await deliver({ user: creator, key, templates, vars: ctx.vars, eventId: ctx.event._id, inApp: true, email: true });
  } catch (err) {
    console.error('notifyDecision failed:', err.message);
  }
}

// An event was created or resubmitted: approvers of the organisation. In-app.
async function notifyApproversNewSubmission(event, isResubmission) {
  try {
    const ctx = await eventVars(event);
    if (!ctx) return;
    const approvers = await User.find({
      isActive: true,
      _id: { $ne: ctx.event.createdBy },
      affiliations: { $elemMatch: { organisationId: ctx.event.organisationId, type: 'approver' } },
    }).lean();
    if (!approvers.length) return;
    const templates = await getTemplates();
    const vars = { ...ctx.vars };
    if (isResubmission) vars.title = `${vars.title} (resubmitted)`;
    await deliverToMany(approvers, (u) =>
      deliver({ user: u, key: 'APPROVER_ALERT', templates, vars, eventId: ctx.event._id, inApp: true, email: false })
    );
  } catch (err) {
    console.error('notifyApproversNewSubmission failed:', err.message);
  }
}

// An approved event was cancelled: students with an ACTIVE registration.
async function notifyEventCancelled(event, reason) {
  try {
    const Registration = mongoose.models.Registration; // Danial's model; absent until it is merged
    if (!Registration) return;
    const ctx = await eventVars(event, { reason: reason || (event && event.cancellationReason) || '' });
    if (!ctx) return;
    const regs = await Registration.find({ eventId: ctx.event._id, status: 'ACTIVE' }).select('userId').lean();
    const ids = regs.map((r) => r.userId).filter((id) => String(id) !== String(ctx.event.createdBy));
    if (!ids.length) return;
    const users = await User.find({ _id: { $in: ids }, isActive: true }).lean();
    const templates = await getTemplates();
    await deliverToMany(users, (u) =>
      deliver({ user: u, key: 'CANCELLED', templates, vars: ctx.vars, eventId: ctx.event._id, inApp: true, email: true })
    );
  } catch (err) {
    console.error('notifyEventCancelled failed:', err.message);
  }
}

// Attendance finished: email the certificate PDF to one student, plus an in-app
// note. Returns true when the email was sent, false otherwise.
async function sendCertificateEmail(user, event, pdfBuffer, certificateNo) {
  try {
    const u = user && user.email ? user : await User.findById(idOf(user)).lean();
    const ctx = await eventVars(event);
    if (!u || !ctx) return false;
    const templates = await getTemplates();
    const subject = render(templates.CERTIFICATE.subject, ctx.vars);
    const body = render(templates.CERTIFICATE.body, ctx.vars);
    try {
      await Notification.create({ userId: u._id, type: 'CERTIFICATE', title: subject, body, eventId: ctx.event._id });
    } catch (err) {
      if (!(err && err.code === 11000)) throw err; // a resend keeps its one in-app note
    }
    const { ok } = await sendEmail({
      to: u.email,
      type: 'CERTIFICATE',
      subject,
      text: body,
      userId: u._id,
      eventId: ctx.event._id,
      attachments: [
        {
          name: `certificate-${certificateNo || 'iba-events-hub'}.pdf`,
          mimeType: 'application/pdf',
          base64: Buffer.from(pdfBuffer || '').toString('base64'),
        },
      ],
    });
    return Boolean(ok);
  } catch (err) {
    console.error('sendCertificateEmail failed:', err.message);
    return false;
  }
}

// Sign up, resend and forgot password. kind is 'VERIFY' or 'RESET'. Email only.
async function sendCodeEmail(email, kind, code) {
  try {
    const key = kind === 'RESET' ? 'RESET_CODE' : 'VERIFY_CODE';
    const templates = await getTemplates();
    const vars = { code };
    await sendEmail({
      to: email,
      type: key,
      subject: render(templates[key].subject, vars),
      text: render(templates[key].body, vars),
    });
  } catch (err) {
    console.error('sendCodeEmail failed:', err.message); // never log the code
  }
}

module.exports = {
  DEFAULT_TEMPLATES,
  render,
  getTemplates,
  notifyEventPublished,
  notifyRegistrationConfirmed,
  notifyDecision,
  notifyApproversNewSubmission,
  notifyEventCancelled,
  sendCertificateEmail,
  sendCodeEmail,
};
