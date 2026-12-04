const mongoose = require('mongoose');

// A student follows an organisation (SB2-10, doc 6.1). One row per pair.
const followSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    organisationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organisation', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

followSchema.index({ userId: 1, organisationId: 1 }, { unique: true });
followSchema.index({ organisationId: 1 });

module.exports = mongoose.model('Follow', followSchema);
