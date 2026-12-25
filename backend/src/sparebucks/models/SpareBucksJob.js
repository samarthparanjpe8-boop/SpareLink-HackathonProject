const mongoose = require('mongoose');
const { JOB_TYPES, JOB_STATUSES } = require('../constants');

const spareBucksJobSchema = new mongoose.Schema(
  {
    jobId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    type: {
      type: String,
      enum: Object.values(JOB_TYPES),
      required: true,
    },
    idempotencyKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    status: {
      type: String,
      enum: Object.values(JOB_STATUSES),
      default: JOB_STATUSES.PENDING,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxAttempts: {
      type: Number,
      default: 5,
      min: 1,
    },
    nextRunAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    lockedAt: { type: Date },
    lockedBy: { type: String, trim: true },
    lastError: { type: String, trim: true, maxlength: 1000 },
    result: { type: mongoose.Schema.Types.Mixed },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

spareBucksJobSchema.index({ status: 1, nextRunAt: 1 });
spareBucksJobSchema.index({ type: 1, status: 1 });

module.exports =
  mongoose.models.SpareBucksJob || mongoose.model('SpareBucksJob', spareBucksJobSchema);
