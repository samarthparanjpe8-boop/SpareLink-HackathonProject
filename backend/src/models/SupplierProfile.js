const mongoose = require('mongoose');
const { SUPPLIER_TYPE_LIST } = require('../constants/supplierTypes');

const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

const geoPointSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point',
    },
    coordinates: {
      type: [Number],
      required: true,
      validate: {
        validator(coords) {
          return (
            Array.isArray(coords) &&
            coords.length === 2 &&
            Number.isFinite(coords[0]) &&
            Number.isFinite(coords[1]) &&
            coords[0] >= -180 &&
            coords[0] <= 180 &&
            coords[1] >= -90 &&
            coords[1] <= 90
          );
        },
        message: 'Location coordinates must be [longitude, latitude] within valid bounds',
      },
    },
  },
  { _id: false }
);

const verificationDocSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: 'Document' },
    url: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const supplierProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    businessName: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    supplierType: {
      type: String,
      enum: SUPPLIER_TYPE_LIST,
      required: [true, 'Supplier type is required'],
    },
    industriesServed: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Industry' }],
      required: true,
      validate: {
        validator(val) {
          return Array.isArray(val) && val.length >= 1;
        },
        message: 'At least one industry served must be selected',
      },
    },
    machinerySupported: {
      type: [String],
      default: [],
    },
    componentCategories: {
      type: [String],
      default: [],
    },
    brandsSupported: {
      type: [String],
      default: [],
    },
    servicesOffered: {
      type: [String],
      default: [],
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
    },
    pinCode: {
      type: String,
      required: [true, 'PIN code is required'],
      trim: true,
    },
    location: {
      type: geoPointSchema,
      required: true,
    },
    gstNumber: {
      type: String,
      trim: true,
      uppercase: true,
      validate: {
        validator(val) {
          if (!val) return true;
          return GST_REGEX.test(val);
        },
        message: 'Invalid GST number format',
      },
    },
    logoUrl: {
      type: String,
      trim: true,
    },
    verificationDocuments: {
      type: [verificationDocSchema],
      default: [],
    },
    verificationStatus: {
      type: String,
      enum: ['unverified', 'pending', 'verified', 'rejected'],
      default: 'unverified',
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

supplierProfileSchema.index({ supplierType: 1, verificationStatus: 1 });
supplierProfileSchema.index({ industriesServed: 1 });
supplierProfileSchema.index({ componentCategories: 1 });
supplierProfileSchema.index({ brandsSupported: 1 });
supplierProfileSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('SupplierProfile', supplierProfileSchema);
