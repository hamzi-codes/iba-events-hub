const mongoose = require('mongoose');

const OFFSETS = [15, 60, 1440]; // minutes before the start: 15 minutes, 1 hour, 1 day

// One row per reminder time (FR-ENG-04). The phone schedules the local notification (D23).
const reminderSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    offsetMinutes: { type: Number, enum: OFFSETS, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

reminderSchema.index({ userId: 1, eventId: 1, offsetMinutes: 1 }, { unique: true });

module.exports = mongoose.model('Reminder', reminderSchema);
module.exports.OFFSETS = OFFSETS;
