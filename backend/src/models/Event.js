const mongoose = require('mongoose');

const STATUSES = ['DRAFT', 'PENDING', 'CHANGES_REQUESTED', 'APPROVED', 'REJECTED', 'CANCELLED'];

// A draft only needs a title (D25). Everything else is required from PENDING onwards.
const notDraft = function notDraft() {
  return this.status !== 'DRAFT';
};

const eventSchema = new mongoose.Schema(
  {
    organisationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organisation', required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    eventType: { type: String, required: notDraft, trim: true, default: '' },
    startAt: { type: Date, required: notDraft, default: null }, // UTC
    endAt: { type: Date, required: notDraft, default: null }, // UTC
    venueId: { type: mongoose.Schema.Types.ObjectId, ref: 'Venue', default: null }, // empty when online
    isOnline: { type: Boolean, default: false },
    capacity: { type: Number, min: 1, default: null },
    registrationRequired: { type: Boolean, default: false },
    registeredCount: { type: Number, min: 0, default: 0 }, // ACTIVE registrations, kept by register and cancel (D18)
    attendanceEnabled: { type: Boolean, default: false }, // used in Sprint 2
    attendanceFinalised: { type: Boolean, default: false }, // set by Finish attendance (D20)
    attendanceFinalisedAt: { type: Date, default: null },
    speakerName: { type: String, trim: true, default: '' },
    speakerDesignation: { type: String, trim: true, default: '' },
    presenterName: { type: String, trim: true, default: '' },
    thesisTitle: { type: String, trim: true, default: '' },
    supervisorName: { type: String, trim: true, default: '' },
    eventCategories: { type: [String], default: [] }, // keys from settings.eventCategories, 0 to 3
    status: { type: String, enum: STATUSES, default: 'PENDING' },
    // When the event last entered a status that holds a venue slot (create, resubmit,
    // submit a draft). The older claim wins a race for the same slot (D26, doc 6.12).
    slotClaimedAt: { type: Date, default: null },
    // 48-hour approver reminder (SB2-06, doc 6.11)
    approverReminderCount: { type: Number, default: 0 },
    lastApproverReminderAt: { type: Date, default: null },
    cancelledAfterApproval: { type: Boolean, default: false },
    cancellationReason: { type: String, trim: true, default: null },
  },
  { timestamps: true }
);

eventSchema.index({ venueId: 1, startAt: 1, endAt: 1 });
eventSchema.index({ organisationId: 1, status: 1 });
eventSchema.index({ status: 1, startAt: 1 });
eventSchema.index({ eventCategories: 1, startAt: 1 });

module.exports = mongoose.model('Event', eventSchema);
module.exports.STATUSES = STATUSES;