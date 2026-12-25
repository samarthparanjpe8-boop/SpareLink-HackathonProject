const mongoose = require('mongoose');
const {
  SETTLEMENT_METHODS,
  SETTLEMENT_STATUSES,
  GATEWAY_PROVIDERS,
} = require('../constants');

const settlementSchema = new mongoose.Schema(
  {
    settlementId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    dealerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    orderId: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    amountInPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: 'amountInPaise must be a positive safe integer',
      },
    },
    spareBucks: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: 'spareBucks must be a whole integer',
      },
    },
    settlementMethod: {
      type: String,
      enum: Object.values(SETTLEMENT_METHODS),
      required: true,
    },
    bankAccountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BankAccount',
    },
    status: {
      type: String,
      enum: Object.values(SETTLEMENT_STATUSES),
      default: SETTLEMENT_STATUSES.PENDING,
    },
    eligibleAt: {
      type: Date,
      required: true,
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
    failureReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    retryCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    completedAt: { type: Date },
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

settlementSchema.index({ dealerId: 1, createdAt: -1 });
settlementSchema.index({ status: 1, updatedAt: 1 });
settlementSchema.index(
  { dealerId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);

module.exports =
  mongoose.models.Settlement || mongoose.model('Settlement', settlementSchema);
