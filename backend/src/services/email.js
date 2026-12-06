// Sending email (SB2-02, doc 6.5).
//
//   sendEmail({ to, subject, text, attachments, type, userId, eventId }) -> { ok }
//
// It tries once and retries twice (after about 2 and 4 seconds), writes one row
// to emailLog and never throws. Attachments are { name, mimeType, base64 }.
//
// EMAIL_MODE=console  prints the message in the server log (development only)
// EMAIL_MODE=relay    posts to the Google Apps Script web app (EMAIL_RELAY_URL)
// EMAIL_MODE=smtp     sends through Nodemailer (kept for local use)

const nodemailer = require('nodemailer');
const env = require('../config/env');
const EmailLog = require('../models/EmailLog');

const RETRY_DELAYS_MS = [2000, 4000];
const RELAY_TIMEOUT_MS = 8000;
// The body of these is never stored, because it contains the code itself.
const CODE_TYPES = ['VERIFY_CODE', 'RESET_CODE'];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let transporter = null;
function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    });
  }
  return transporter;
}

// One delivery attempt. Throws an Error with a short message on failure.
async function deliver({ to, subject, text, attachments }) {
  if (env.emailMode === 'console') {
    console.log(`[email:console] To: ${to}\n  Subject: ${subject}\n  ${String(text).replace(/\n/g, '\n  ')}`);
    return;
  }

  if (env.emailMode === 'relay') {
    if (!env.emailRelayUrl || !env.emailRelaySecret) {
      throw new Error('Email relay is not configured (EMAIL_RELAY_URL and EMAIL_RELAY_SECRET).');
    }
    // Google answers a web app call with a redirect. fetch follows it by default.
    const res = await fetch(env.emailRelayUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // avoids a CORS-style preflight on Apps Script
      body: JSON.stringify({ secret: env.emailRelaySecret, to, subject, text, attachments: attachments || [] }),
      redirect: 'follow',
      signal: AbortSignal.timeout(RELAY_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Relay answered HTTP ${res.status}.`);
    let body;
    try {
      body = await res.json();
    } catch {
      throw new Error('Relay did not answer with JSON (check the web app is deployed for Anyone).');
    }
    if (!body || body.ok !== true) throw new Error(`Relay refused: ${(body && body.error) || 'unknown error'}.`);
    return;
  }

  // smtp
  await getTransporter().sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
    attachments: (attachments || []).map((a) => ({
      filename: a.name,
      contentType: a.mimeType,
      content: Buffer.from(a.base64, 'base64'),
    })),
  });
}

// existingLogId: a retry from the delivery failures screen updates that row instead of adding a new one.
async function sendEmail({ to, subject, text, attachments, type, userId, eventId, retryDelaysMs, existingLogId } = {}) {
  const delays = retryDelaysMs || RETRY_DELAYS_MS;
  const kind = type || 'GENERAL';
  let attempts = 0;
  let lastError = null;
  let ok = false;

  try {
    if (!to || !subject) throw new Error('Missing recipient or subject.');
    for (let i = 0; i <= delays.length; i += 1) {
      attempts += 1;
      try {
        await deliver({ to, subject, text: text || '', attachments });
        ok = true;
        lastError = null;
        break;
      } catch (err) {
        lastError = String((err && err.message) || err).slice(0, 300);
        if (i < delays.length) await sleep(delays[i]);
      }
    }
  } catch (err) {
    lastError = String((err && err.message) || err).slice(0, 300);
  }

  try {
    if (existingLogId) {
      await EmailLog.updateOne(
        { _id: existingLogId },
        { $set: { status: ok ? 'SENT' : 'FAILED', lastError, lastAttemptAt: new Date() }, $inc: { attempts: attempts || 1 } }
      );
    } else {
      await EmailLog.create({
        to: to || 'unknown',
        type: kind,
        subject: subject || '',
        bodyText: CODE_TYPES.includes(kind) ? '' : text || '',
        status: ok ? 'SENT' : 'FAILED',
        attempts: attempts || 1,
        lastError,
        userId: userId || null,
        eventId: eventId || null,
        lastAttemptAt: new Date(),
      });
    }
  } catch (err) {
    console.error('Could not write emailLog:', err.message);
  }
  if (!ok) console.error(`[email] ${kind} to ${to} failed after ${attempts} attempt(s): ${lastError}`);
  return { ok };
}

// Sign-up and resend (doc 6.6: sendCodeEmail). Throws when the email could not be
// sent, because auth.js tells the person to tap Resend in that case.
async function sendVerificationCode(to, code) {
  const { ok } = await sendEmail({
    to,
    type: 'VERIFY_CODE',
    subject: 'Your IBA Events Hub code',
    text: `Your code is ${code}. It is valid for 24 hours. If you did not sign up for IBA Events Hub, ignore this email.`,
  });
  if (!ok) throw new Error('Verification email could not be sent.');
}

module.exports = { sendEmail, sendVerificationCode };
