const mongoose = require('mongoose');
const { BANK_VERIFICATION_STATUSES } = require('../constants');

const bankAccountSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    accountHolderName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    encryptedAccountNumber: {
      type: String,
      required: true,
      select: false,
    },
    encryptedIFSC: {
      type: String,
      required: true,
      select: false,
    },
    accountNumberHash: {
      type: String,
      required: true,
      select: false,
    },
    accountLast4: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4,
    },
    maskedAccountNumber: {
      type: String,
      required: true,
      trim: true,
    },
    maskedIFSC: {
      type: String,
      required: true,
      trim: true,
    },
    bankName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    verificationStatus: {
      type: String,
      enum: Object.values(BANK_VERIFICATION_STATUSES),
      default: BANK_VERIFICATION_STATUSES.UNVERIFIED,
    },
    verificationReference: {
      type: String,
      trim: true,
    },
    verifiedAt: { type: Date },
    isSandboxVerification: { type: Boolean, default: true },
    isDefault: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.encryptedAccountNumber;
        delete ret.encryptedIFSC;
        delete ret.accountNumberHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

bankAccountSchema.index({ userId: 1, isActive: 1, isDefault: -1 });
bankAccountSchema.index(
  { userId: 1, accountNumberHash: 1, isActive: 1 },
  { unique: true, partialFilterExpression: { isActive: true } }
);

module.exports =
  mongoose.models.BankAccount || mongoose.model('BankAccount', bankAccountSchema);
