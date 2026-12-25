const mongoose = require('mongoose');
const {
  WALLET_TXN_TYPES,
  TXN_DIRECTIONS,
  WALLET_TXN_STATUSES,
  GATEWAY_PROVIDERS,
} = require('../constants');

const walletTransactionSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    counterpartyUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    orderId: {
      type: String,
      trim: true,
    },
    amountInPaise: {
      type: Number,
      required: true,
      min: [1, 'Transaction amount must be positive'],
      validate: {
        validator: Number.isSafeInteger,
        message: 'amountInPaise must be a safe integer',
      },
    },
    spareBucks: {
      type: Number,
      required: true,
      min: [0, 'spareBucks cannot be negative'],
      validate: {
        validator: Number.isSafeInteger,
        message: 'spareBucks must be a whole integer',
      },
    },
    transactionType: {
      type: String,
      enum: Object.values(WALLET_TXN_TYPES),
      required: true,
    },
    direction: {
      type: String,
      enum: Object.values(TXN_DIRECTIONS),
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(WALLET_TXN_STATUSES),
      required: true,
      default: WALLET_TXN_STATUSES.INITIATED,
    },
    provider: {
      type: String,
      enum: Object.values(GATEWAY_PROVIDERS),
      default: GATEWAY_PROVIDERS.SANDBOX,
    },
    isSandbox: {
      type: Boolean,
      default: true,
    },
    gatewayReference: {
      type: String,
      trim: true,
    },
    idempotencyKey: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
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

walletTransactionSchema.index({ userId: 1, createdAt: -1 });
walletTransactionSchema.index({ orderId: 1, transactionType: 1 });
walletTransactionSchema.index({ status: 1, createdAt: -1 });
walletTransactionSchema.index(
  { userId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);
walletTransactionSchema.index(
  { gatewayReference: 1, transactionType: 1 },
  { unique: true, partialFilterExpression: { gatewayReference: { $type: 'string' } } }
);

module.exports =
  mongoose.models.WalletTransaction ||
  mongoose.model('WalletTransaction', walletTransactionSchema);
