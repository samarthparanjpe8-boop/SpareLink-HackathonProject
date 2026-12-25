const mongoose = require('mongoose');
const {
  PURCHASE_APPROVAL_STATUSES,
  PAYMENT_STATUSES,
  DEALER_SETTLEMENT_PREFERENCES,
  RESERVATION_STATUSES,
  GATEWAY_PROVIDERS,
} = require('../constants');

const integerPaiseNonNeg = {
  type: Number,
  required: true,
  default: 0,
  min: 0,
  validate: {
    validator: Number.isSafeInteger,
    message: 'Amount must be a safe integer in paise',
  },
};

const purchaseOrderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    dealerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SparePart',
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      default: 1,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: 'quantity must be a positive integer',
      },
    },
    unitPriceInPaise: { ...integerPaiseNonNeg },
    amountInPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: 'amountInPaise must be a positive safe integer',
      },
    },
    spareBucksAmount: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: 'spareBucksAmount must be a whole integer',
      },
    },
    walletPaidInPaise: { ...integerPaiseNonNeg },
    gatewayAmountInPaise: { ...integerPaiseNonNeg },
    securityDepositInPaise: { ...integerPaiseNonNeg },
    minimumSecurityDepositInPaise: { ...integerPaiseNonNeg },
    purchaseApprovalStatus: {
      type: String,
      enum: Object.values(PURCHASE_APPROVAL_STATUSES),
      default: PURCHASE_APPROVAL_STATUSES.PENDING,
    },
    assignedApproverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedAt: { type: Date },
    approvalNote: { type: String, trim: true, maxlength: 1000 },
    rejectionReason: { type: String, trim: true, maxlength: 1000 },
    approvalEscalated: { type: Boolean, default: false },
    approvalEscalatedAt: { type: Date },
    paymentStatus: {
      type: String,
      enum: Object.values(PAYMENT_STATUSES),
      default: PAYMENT_STATUSES.INITIATED,
    },
    dealerSettlementPreference: {
      type: String,
      enum: Object.values(DEALER_SETTLEMENT_PREFERENCES),
      default: DEALER_SETTLEMENT_PREFERENCES.UNSELECTED,
    },
    preferenceSelectedAt: { type: Date },
    holdingStartTime: { type: Date },
    holdingEndTime: { type: Date },
    gatewaySettlementEligible: { type: Boolean, default: false },
    settlementEligibility: {
      type: String,
      enum: ['not_started', 'holding', 'awaiting_approval', 'restricted_rejected', 'eligible', 'converted_marketplace', 'settlement_requested', 'settled', 'refunded'],
      default: 'not_started',
    },
    reservationStatus: {
      type: String,
      enum: Object.values(RESERVATION_STATUSES),
      default: RESERVATION_STATUSES.NONE,
    },
    provider: {
      type: String,
      enum: Object.values(GATEWAY_PROVIDERS),
      default: GATEWAY_PROVIDERS.SANDBOX,
    },
    isSandbox: { type: Boolean, default: true },
    gatewayOrderId: { type: String, trim: true },
    gatewayPaymentId: { type: String, trim: true },
    gatewayRefundId: { type: String, trim: true },
    idempotencyKey: { type: String, trim: true },
    buyerTransactionId: { type: String, trim: true },
    dealerTransactionId: { type: String, trim: true },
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

purchaseOrderSchema.index({ buyerId: 1, createdAt: -1 });
purchaseOrderSchema.index({ dealerId: 1, createdAt: -1 });
purchaseOrderSchema.index({ purchaseApprovalStatus: 1, holdingEndTime: 1 });
purchaseOrderSchema.index({ paymentStatus: 1, holdingEndTime: 1 });
purchaseOrderSchema.index(
  { buyerId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);
purchaseOrderSchema.index(
  { gatewayOrderId: 1 },
  { unique: true, partialFilterExpression: { gatewayOrderId: { $type: 'string' } } }
);

module.exports =
  mongoose.models.PurchaseOrder ||
  mongoose.model('PurchaseOrder', purchaseOrderSchema);
