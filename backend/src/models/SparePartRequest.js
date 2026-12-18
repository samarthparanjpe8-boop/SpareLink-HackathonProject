const mongoose = require('mongoose');
const { REQUEST_STATUSES } = require('../constants/statuses');

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: Object.values(REQUEST_STATUSES),
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    note: {
      type: String,
      trim: true,
    },
    changedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const sparePartRequestSchema = new mongoose.Schema(
  {
    requestId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    factoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FactoryProfile',
      required: true,
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SupplierProfile',
      required: true,
    },
    sparePartId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SparePart',
      required: true,
    },
    industryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Industry',
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    targetPrice: {
      type: Number,
      min: 0,
    },
    quotedPrice: {
      type: Number,
      min: 0,
    },
    deliveryLocation: {
      type: String,
      required: true,
      trim: true,
    },
    requiredDeliveryDate: {
      type: Date,
    },
    additionalRequirements: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    status: {
      type: String,
      enum: Object.values(REQUEST_STATUSES),
      default: REQUEST_STATUSES.PENDING,
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  { timestamps: true }
);

sparePartRequestSchema.index({ factoryId: 1, status: 1, createdAt: -1 });
sparePartRequestSchema.index({ supplierId: 1, status: 1, createdAt: -1 });

module.exports =
  mongoose.models.SparePartRequest ||
  mongoose.model('SparePartRequest', sparePartRequestSchema);
