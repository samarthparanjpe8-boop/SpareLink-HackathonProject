const mongoose = require('mongoose');
const { SUPPLIER_TYPE_LIST } = require('../constants/supplierTypes');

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

const factoryProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    industries: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Industry' }],
      required: true,
      validate: {
        validator(val) {
          return Array.isArray(val) && val.length >= 1;
        },
        message: 'At least one industry must be selected',
      },
    },
    machinery: {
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
    procurementPreferences: {
      preferredRadiusKm: {
        type: Number,
        min: 1,
        default: 100,
      },
      preferredSupplierTypes: {
        type: [String],
        enum: SUPPLIER_TYPE_LIST,
        default: [],
      },
      alertLeadDays: {
        type: Number,
        min: 1,
        default: 30,
      },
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

factoryProfileSchema.index({ industries: 1 });
factoryProfileSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('FactoryProfile', factoryProfileSchema);
