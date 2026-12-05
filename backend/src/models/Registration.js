const mongoose = require('mongoose');

const STATUSES = ['ACTIVE', 'CANCELLED'];

// One record per student per event (doc 6.1). Cancelling keeps the record;
// registering again re-activates it (D19).
const registrationSchema = new mongoose.Schema(
  {
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: STATUSES, default: 'ACTIVE' },
    registeredAt: { type: Date, default: Date.now },
    cancelledAt: { type: Date, default: null },
    attended: { type: Boolean, default: false },
    attendanceMarkedAt: { type: Date, default: null },
    attendanceMarkedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

registrationSchema.index({ eventId: 1, userId: 1 }, { unique: true });
registrationSchema.index({ eventId: 1, status: 1 });
registrationSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('Registration', registrationSchema);
module.exports.STATUSES = STATUSES;
