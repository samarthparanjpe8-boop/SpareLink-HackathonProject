const mongoose = require('mongoose');
const { FORECAST_CONFIDENCE } = require('../constants/statuses');

const aiForecastSchema = new mongoose.Schema(
  {
    organisationId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    organisationType: {
      type: String,
      enum: ['factory', 'supplier'],
      required: true,
    },
    industryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Industry',
      required: true,
    },
    sparePartId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SparePart',
      required: true,
    },
    historicalDataWindow: {
      startDate: Date,
      endDate: Date,
      transactionCount: { type: Number, required: true, min: 0 },
    },
    predictionHorizonDays: {
      type: Number,
      default: 30,
      min: 1,
    },
    predictedQuantity: {
      expected: { type: Number, default: 0 },
      min: { type: Number, default: 0 },
      max: { type: Number, default: 0 },
    },
    predictedReorderDate: {
      type: Date,
    },
    predictedDemand: {
      type: Number,
      default: 0,
    },
    confidenceOrUncertainty: {
      level: {
        type: String,
        enum: Object.values(FORECAST_CONFIDENCE),
        required: true,
      },
      coefficientOfVariation: { type: Number },
      note: { type: String },
    },
    modelVersion: {
      type: String,
      default: 'wma-ses-v1',
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

aiForecastSchema.index({
  organisationId: 1,
  organisationType: 1,
  sparePartId: 1,
  generatedAt: -1,
});

module.exports =
  mongoose.models.AIForecast ||
  mongoose.model('AIForecast', aiForecastSchema);
