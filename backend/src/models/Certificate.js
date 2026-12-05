const mongoose = require('mongoose');

const EMAIL_STATUSES = ['PENDING', 'SENT', 'FAILED'];

// One participation certificate per present student (FR-CRT-01). The PDF is not stored:
// it is made again whenever it is emailed or downloaded.
const certificateSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    certificateNo: { type: String, required: true },
    issuedAt: { type: Date, default: Date.now },
    emailStatus: { type: String, enum: EMAIL_STATUSES, default: 'PENDING' },
    attemptingAt: { type: Date, default: null }, // short claim so two calls do not send the same email
  },
  { timestamps: true }
);

certificateSchema.index({ eventId: 1, userId: 1 }, { unique: true });
certificateSchema.index({ userId: 1, issuedAt: -1 });

module.exports = mongoose.model('Certificate', certificateSchema);
module.exports.EMAIL_STATUSES = EMAIL_STATUSES;
