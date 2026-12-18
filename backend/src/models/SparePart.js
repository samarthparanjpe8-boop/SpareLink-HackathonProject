const mongoose = require('mongoose');

const PART_CONDITIONS = ['new', 'refurbished', 'used'];
const AVAILABILITY_STATUSES = ['in_stock', 'low_stock', 'out_of_stock', 'made_to_order'];

function computeAvailabilityStatus(availableQuantity, lowStockThreshold = 5, currentStatus = 'in_stock') {
  if (currentStatus === 'made_to_order') {
    return 'made_to_order';
  }
  if (availableQuantity <= 0) {
    return 'out_of_stock';
  }
  if (availableQuantity <= lowStockThreshold) {
    return 'low_stock';
  }
  return 'in_stock';
}

const sparePartSchema = new mongoose.Schema(
  {
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SupplierProfile',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Part name is required'],
      trim: true,
    },
    partNumber: {
      type: String,
      required: [true, 'Part number is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    industryIds: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Industry' }],
      required: true,
      validate: {
        validator(val) {
          return Array.isArray(val) && val.length >= 1;
        },
        message: 'At least one industry must be selected',
      },
    },
    machineryCategories: {
      type: [String],
      default: [],
    },
    componentCategory: {
      type: String,
      required: [true, 'Component category is required'],
      trim: true,
    },
    manufacturer: {
      type: String,
      required: [true, 'Manufacturer is required'],
      trim: true,
    },
    specifications: {
      type: Map,
      of: String,
      default: {},
    },
    images: {
      type: [String],
      default: [],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true,
    },
    availableQuantity: {
      type: Number,
      required: [true, 'Available quantity is required'],
      min: [0, 'Available quantity cannot be negative'],
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: [0, 'Low stock threshold cannot be negative'],
    },
    minimumOrderQuantity: {
      type: Number,
      default: 1,
      min: [1, 'Minimum order quantity must be at least 1'],
    },
    condition: {
      type: String,
      enum: PART_CONDITIONS,
      default: 'new',
    },
    availabilityStatus: {
      type: String,
      enum: AVAILABILITY_STATUSES,
      default: 'in_stock',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      flattenMaps: true,
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

sparePartSchema.index({
  name: 'text',
  partNumber: 'text',
  manufacturer: 'text',
  description: 'text',
  componentCategory: 'text',
  machineryCategories: 'text',
});
sparePartSchema.index({ industryIds: 1, componentCategory: 1, availabilityStatus: 1, price: 1 });
sparePartSchema.index({ supplierId: 1, isActive: 1 });
sparePartSchema.index({ partNumber: 1, manufacturer: 1 });

sparePartSchema.statics.computeAvailabilityStatus = computeAvailabilityStatus;
sparePartSchema.statics.PART_CONDITIONS = PART_CONDITIONS;
sparePartSchema.statics.AVAILABILITY_STATUSES = AVAILABILITY_STATUSES;

module.exports = mongoose.model('SparePart', sparePartSchema);
