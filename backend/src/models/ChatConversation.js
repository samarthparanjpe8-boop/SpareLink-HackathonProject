const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema(
  {
    sender: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    intent: {
      type: String,
      trim: true,
    },
    cards: {
      type: mongoose.Schema.Types.Mixed,
      default: { parts: [], suppliers: [] },
    },
    links: {
      type: [{ label: String, path: String }],
      default: [],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const chatConversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['factory', 'supplier'],
      required: true,
    },
    conversationTitle: {
      type: String,
      default: 'New Procurement Chat',
      trim: true,
      maxlength: 160,
    },
    messages: {
      type: [chatMessageSchema],
      default: [],
    },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    },
  },
  { timestamps: true }
);

chatConversationSchema.index({ userId: 1, updatedAt: -1 });
chatConversationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports =
  mongoose.models.ChatConversation ||
  mongoose.model('ChatConversation', chatConversationSchema);
