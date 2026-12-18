const mongoose = require('mongoose');
const { TRANSACTION_STATUSES } = require('../constants/statuses');

const transactionSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SparePartRequest',
      required: true,
      unique: true,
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
    componentCategory: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    transactionDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    transactionStatus: {
      type: String,
      enum: Object.values(TRANSACTION_STATUSES),
      default: TRANSACTION_STATUSES.CONFIRMED,
    },
    // Optional settlement/logistics fields — explicitly marked not_implemented until enabled
    paymentStatus: {
      type: String,
      enum: ['not_implemented', 'pending', 'paid'],
      default: 'not_implemented',
    },
    deliveryStatus: {
      type: String,
      enum: ['not_implemented', 'pending', 'dispatched', 'delivered'],
      default: 'not_implemented',
    },
  },
  { timestamps: true }
);

transactionSchema.index({ factoryId: 1, transactionStatus: 1, transactionDate: -1 });
transactionSchema.index({ supplierId: 1, transactionStatus: 1, transactionDate: -1 });
transactionSchema.index({ industryId: 1, sparePartId: 1, transactionDate: -1 });

module.exports =
  mongoose.models.Transaction ||
  mongoose.model('Transaction', transactionSchema);
