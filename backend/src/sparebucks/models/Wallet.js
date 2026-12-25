const mongoose = require('mongoose');
const { CURRENCY_INR, WALLET_STATUSES } = require('../constants');

const integerPaiseField = {
  type: Number,
  required: true,
  default: 0,
  min: [0, 'Wallet balance cannot be negative'],
  validate: {
    validator: Number.isSafeInteger,
    message: 'Wallet balance must be an exact safe integer in paise',
  },
};

const walletSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    availableBalance: { ...integerPaiseField },
    pendingBalance: { ...integerPaiseField },
    reservedBalance: { ...integerPaiseField },
    currency: {
      type: String,
      default: CURRENCY_INR,
      enum: [CURRENCY_INR],
      uppercase: true,
      trim: true,
    },
    status: {
      type: String,
      enum: Object.values(WALLET_STATUSES),
      default: WALLET_STATUSES.ACTIVE,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

walletSchema.index({ status: 1 });

module.exports = mongoose.models.Wallet || mongoose.model('Wallet', walletSchema);
