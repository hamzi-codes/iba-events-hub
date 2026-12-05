const mongoose = require('mongoose');

// A student's starred event (FR-ENG-01). One record per pair.
const favouriteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

favouriteSchema.index({ userId: 1, eventId: 1 }, { unique: true });

module.exports = mongoose.model('Favourite', favouriteSchema);
