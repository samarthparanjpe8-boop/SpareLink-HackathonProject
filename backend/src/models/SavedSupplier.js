const mongoose = require('mongoose');

const savedSupplierSchema = new mongoose.Schema(
  {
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
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

savedSupplierSchema.index({ factoryId: 1, supplierId: 1 }, { unique: true });

module.exports = mongoose.model('SavedSupplier', savedSupplierSchema);
