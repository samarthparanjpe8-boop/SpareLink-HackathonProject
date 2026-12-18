const mongoose = require('mongoose');

const industrySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Industry name is required'],
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: [true, 'Industry slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Industry description is required'],
      trim: true,
    },
    icon: {
      type: String,
      required: [true, 'Industry icon key is required'],
      trim: true,
    },
    subcategories: {
      type: [String],
      default: [],
    },
    relevantMachinery: {
      type: [String],
      default: [],
    },
    componentCategories: {
      type: [String],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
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

industrySchema.index({ isActive: 1, name: 1 });

module.exports = mongoose.model('Industry', industrySchema);
