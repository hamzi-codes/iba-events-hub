// Notification service (SB2-04, doc 6.4 and 6.6).
//
// These are the function names and arguments everyone calls. Every function is
// async, never throws and returns nothing useful (except sendCertificateEmail,
// which returns true or false). Call them AFTER the main action has succeeded.
//
// STUB: for now every function only logs a line and does nothing else, so
// Danial can add the calls to approvals, registration and attendance today. Ali
// replaces the bodies with the real in-app and email delivery (templates, follow
// and preference checks, one notice per user per event per key).

const env = require('../config/env');

function stubLog(name, detail) {
  if (env.nodeEnv !== 'test') console.log(`[notify:stub] ${name} ${detail}`);
}

const idOf = (v) => (v && (v._id || v.id)) || v;

// Event approved: followers of the organisation (not the creator), if their
// preferences allow. In-app and email. Called by the approve code.
async function notifyEventPublished(event) {
  try {
    stubLog('notifyEventPublished', `event=${idOf(event)}`);
  } catch (err) {
    console.error('notifyEventPublished failed:', err.message);
  }
}

// Registration succeeded: the student. In-app and email, cannot be switched off.
async function notifyRegistrationConfirmed(userId, event) {
  try {
    stubLog('notifyRegistrationConfirmed', `user=${idOf(userId)} event=${idOf(event)}`);
  } catch (err) {
    console.error('notifyRegistrationConfirmed failed:', err.message);
  }
}

// An authority decided: the event's creator. decision is 'APPROVED', 'REJECTED'
// or 'CHANGES_REQUESTED'. In-app and email, cannot be switched off.
async function notifyDecision(event, decision, comment) {
  try {
    stubLog('notifyDecision', `event=${idOf(event)} decision=${decision} comment=${comment ? 'yes' : 'no'}`);
  } catch (err) {
    console.error('notifyDecision failed:', err.message);
  }
}

// An event was created or resubmitted: approvers of the organisation. In-app.
async function notifyApproversNewSubmission(event, isResubmission) {
  try {
    stubLog('notifyApproversNewSubmission', `event=${idOf(event)} resubmission=${Boolean(isResubmission)}`);
  } catch (err) {
    console.error('notifyApproversNewSubmission failed:', err.message);
  }
}

// An approved event was cancelled: students with an ACTIVE registration.
async function notifyEventCancelled(event, reason) {
  try {
    stubLog('notifyEventCancelled', `event=${idOf(event)} reason=${reason ? 'yes' : 'no'}`);
  } catch (err) {
    console.error('notifyEventCancelled failed:', err.message);
  }
}

// Attendance finished: email the certificate PDF to one student, plus an in-app
// note. Returns true when the email was sent, false otherwise.
async function sendCertificateEmail(user, event, pdfBuffer, certificateNo) {
  try {
    stubLog('sendCertificateEmail', `user=${idOf(user)} event=${idOf(event)} no=${certificateNo}`);
  } catch (err) {
    console.error('sendCertificateEmail failed:', err.message);
  }
  return false;
}

// Sign up, resend and forgot password. kind is 'VERIFY' or 'RESET'. Email only.
async function sendCodeEmail(email, kind, code) {
  try {
    stubLog('sendCodeEmail', `to=${email} kind=${kind}`); // never log the code
  } catch (err) {
    console.error('sendCodeEmail failed:', err.message);
  }
}

module.exports = {
  notifyEventPublished,
  notifyRegistrationConfirmed,
  notifyDecision,
  notifyApproversNewSubmission,
  notifyEventCancelled,
  sendCertificateEmail,
  sendCodeEmail,
};
