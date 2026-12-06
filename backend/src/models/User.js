const mongoose = require('mongoose');

const ROLES = ['student', 'organiser', 'approver', 'admin'];
const AFFILIATION_TYPES = ['organiser', 'approver'];

const affiliationSchema = new mongoose.Schema(
  {
    organisationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organisation',
      required: true,
    },
    type: { type: String, enum: AFFILIATION_TYPES, required: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    roles: { type: [{ type: String, enum: ROLES }], default: ['student'] },
    affiliations: { type: [affiliationSchema], default: [] },
    isVerified: { type: Boolean, default: false },
    verifyCodeHash: { type: String, default: null },
    verifyCodeExpiresAt: { type: Date, default: null },
    verifyResendCount: { type: Number, default: 0 },
    verifyResendWindowStart: { type: Date, default: null },
    notificationPrefs: {
      newEventEmail: { type: Boolean, default: true },
      newEventInApp: { type: Boolean, default: true },
    },
    // Password reset (SB2-30, doc 6.1 and 7.1). The code is stored only as a hash.
    passwordResetCodeHash: { type: String, default: null },
    passwordResetExpiresAt: { type: Date, default: null },
    passwordResetAttempts: { type: Number, default: 0 }, // wrong guesses on the current code
    passwordResetRequestCount: { type: Number, default: 0 }, // requests in the current hour
    passwordResetWindowStart: { type: Date, default: null },
    // Added to by a password reset or change. A token carries the value it was issued with.
    tokenVersion: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    failedLoginCount: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
  },
  { timestamps: true }
);

// Never let secrets leave the server, even by accident.
userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.passwordHash;
    delete ret.verifyCodeHash;
    delete ret.verifyCodeExpiresAt;
    delete ret.verifyResendCount;
    delete ret.verifyResendWindowStart;
    delete ret.failedLoginCount;
    delete ret.lockUntil;
    delete ret.passwordResetCodeHash;
    delete ret.passwordResetExpiresAt;
    delete ret.passwordResetAttempts;
    delete ret.passwordResetRequestCount;
    delete ret.passwordResetWindowStart;
    delete ret.tokenVersion;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
module.exports.ROLES = ROLES;
module.exports.AFFILIATION_TYPES = AFFILIATION_TYPES;