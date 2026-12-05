const mongoose = require('mongoose');
const { EmailLog, Setting } = require('../models');
const { ApiError } = require('../middleware/errorHandler');
const { sendEmail } = require('../services/email');
const { DEFAULT_TEMPLATES, getTemplates } = require('../services/notify');

const VALIDATION_MESSAGE = 'Some details need fixing. Check the highlighted fields and try again.';
const PLACEHOLDERS = ['title', 'date', 'time', 'venue', 'organisation', 'comment', 'reason', 'code'];
// Emails that cannot be sent again: the code is not stored, and the certificate PDF is not stored.
const NOT_RETRYABLE = ['VERIFY_CODE', 'RESET_CODE', 'CERTIFICATE'];
const MAX_LIST = 200;

const logJson = (l) => ({
  id: String(l._id),
  type: l.type,
  to: l.to,
  subject: l.subject,
  status: l.status,
  attempts: l.attempts,
  lastError: l.lastError || null,
  createdAt: l.createdAt,
});

// GET /admin/delivery-failures?type=&status= (SB2-18, NOT-09, ADM-07). Default status FAILED.
async function listDeliveryFailures(req, res) {
  const { type, status } = req.query;
  const fields = {};
  if (status !== undefined && !['FAILED', 'SENT'].includes(status)) fields.status = 'Use FAILED or SENT.';
  if (type !== undefined && (typeof type !== 'string' || !/^[A-Z_]{1,40}$/.test(type))) fields.type = 'Use a notification type such as NEW_EVENT.';
  if (Object.keys(fields).length) throw new ApiError(400, 'VALIDATION_ERROR', VALIDATION_MESSAGE, fields);

  const filter = { status: status || 'FAILED' };
  if (type) filter.type = type;
  const rows = await EmailLog.find(filter).sort({ createdAt: -1, _id: -1 }).limit(MAX_LIST).lean();
  res.json(rows.map(logJson));
}

// POST /admin/delivery-failures/:id/retry (Could). Sends the stored message again.
async function retryDelivery(req, res) {
  const notFound = () => new ApiError(404, 'NOT_FOUND', 'We could not find that email.');
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound();
  const row = await EmailLog.findById(req.params.id);
  if (!row) throw notFound();
  if (row.status !== 'FAILED') throw new ApiError(409, 'INVALID_STATUS', 'Only failed emails can be sent again.');
  if (NOT_RETRYABLE.includes(row.type) || !row.bodyText) {
    throw new ApiError(409, 'INVALID_STATUS', 'This kind of email cannot be sent again. Ask the person to request a new one.');
  }

  const { ok } = await sendEmail({
    to: row.to,
    subject: row.subject,
    text: row.bodyText,
    type: row.type,
    userId: row.userId,
    eventId: row.eventId,
    existingLogId: row._id,
  });
  const updated = await EmailLog.findById(row._id).lean();
  res.json({ ok, delivery: logJson(updated) });
}

// ---------- wording templates (SB2-19, FR-ADM-08, Could) ----------

const templatesJson = (templates) => ({ templates });

// GET /admin/notification-templates: the default texts with any admin edits on top
async function getNotificationTemplates(req, res) {
  res.json(templatesJson(await getTemplates()));
}

// PUT /admin/notification-templates: { templates: { KEY: { subject, body } } }. Only the keys sent change.
async function putNotificationTemplates(req, res) {
  const sent = req.body && req.body.templates;
  if (!sent || typeof sent !== 'object' || Array.isArray(sent)) {
    throw new ApiError(400, 'VALIDATION_ERROR', VALIDATION_MESSAGE, { templates: 'Send the templates to change.' });
  }
  const fields = {};
  const clean = {};
  for (const [key, value] of Object.entries(sent)) {
    if (!DEFAULT_TEMPLATES[key]) {
      fields[key] = 'This is not a known message.';
      continue;
    }
    const subject = value && typeof value.subject === 'string' ? value.subject.trim() : '';
    const body = value && typeof value.body === 'string' ? value.body.trim() : '';
    if (!subject || !body) {
      fields[key] = 'The subject and the text cannot be empty.';
    } else if (subject.length > 150 || body.length > 1000) {
      fields[key] = 'The subject can be at most 150 characters and the text at most 1000.';
    } else {
      const unknown = [...(subject + body).matchAll(/\{(\w*)\}/g)].map((m) => m[1]).filter((p) => !PLACEHOLDERS.includes(p));
      if (unknown.length) fields[key] = `Unknown placeholder {${unknown[0]}}. Use ${PLACEHOLDERS.map((p) => `{${p}}`).join(' ')}.`;
      else clean[key] = { subject, body };
    }
  }
  if (Object.keys(fields).length) throw new ApiError(400, 'VALIDATION_ERROR', VALIDATION_MESSAGE, fields);
  if (!Object.keys(clean).length) {
    throw new ApiError(400, 'VALIDATION_ERROR', VALIDATION_MESSAGE, { templates: 'Send at least one message to change.' });
  }

  const set = {};
  for (const [key, value] of Object.entries(clean)) set[`notificationTemplates.${key}`] = value;
  await Setting.updateOne({}, { $set: set }, { upsert: true });
  res.json(templatesJson(await getTemplates()));
}

module.exports = {
  listDeliveryFailures,
  retryDelivery,
  getNotificationTemplates,
  putNotificationTemplates,
};
