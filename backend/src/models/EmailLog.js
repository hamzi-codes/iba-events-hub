const mongoose = require('mongoose');

// One row per email the API tried to send (SB2-02, doc 6.1 and 6.5).
// Attachments are not stored. The body of code emails (VERIFY_CODE, RESET_CODE)
// is not stored either, so a code never sits in the database in plain text.
const emailLogSchema = new mongoose.Schema(
  {
    to: { type: String, required: true, trim: true, lowercase: true },
    type: { type: String, required: true, trim: true }, // for example VERIFY_CODE, NEW_EVENT
    subject: { type: String, default: '' },
    bodyText: { type: String, default: '' },
    status: { type: String, enum: ['SENT', 'FAILED'], required: true },
    attempts: { type: Number, default: 1 },
    lastError: { type: String, default: null },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', default: null },
    lastAttemptAt: { type: Date, default: Date.now },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

emailLogSchema.index({ status: 1, createdAt: -1 });
emailLogSchema.index({ type: 1, createdAt: -1 });

module.exports = mongoose.model('EmailLog', emailLogSchema);
