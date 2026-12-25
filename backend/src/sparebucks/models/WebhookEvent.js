const mongoose = require('mongoose');
const { GATEWAY_PROVIDERS } = require('../constants');

const webhookEventSchema = new mongoose.Schema(
  {
    eventId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    provider: {
      type: String,
      enum: Object.values(GATEWAY_PROVIDERS),
      required: true,
    },
    eventType: {
      type: String,
      required: true,
      trim: true,
    },
    payloadHash: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['received', 'processed', 'ignored', 'failed'],
      default: 'received',
    },
    outcome: { type: mongoose.Schema.Types.Mixed },
    processedAt: { type: Date },
  },
  { timestamps: true }
);

webhookEventSchema.index({ provider: 1, eventType: 1, createdAt: -1 });

module.exports =
  mongoose.models.WebhookEvent || mongoose.model('WebhookEvent', webhookEventSchema);
