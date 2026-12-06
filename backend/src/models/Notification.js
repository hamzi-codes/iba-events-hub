const mongoose = require('mongoose');

// One in-app notification (SB2-14, doc 6.1). Private to userId.
// Mongo deletes rows 90 days after createdAt (TTL index).
const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, required: true }, // the key, for example NEW_EVENT
    title: { type: String, required: true },
    body: { type: String, default: '' },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', default: null },
    readAt: { type: Date, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

notificationSchema.index({ userId: 1, createdAt: -1 });
// One notice per person per event for the keys that can only happen once.
notificationSchema.index(
  { userId: 1, type: 1, eventId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      type: { $in: ['NEW_EVENT', 'REGISTRATION_CONFIRMED', 'CANCELLED', 'CERTIFICATE'] },
      eventId: { $type: 'objectId' },
    },
  }
);
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

module.exports = mongoose.model('Notification', notificationSchema);
