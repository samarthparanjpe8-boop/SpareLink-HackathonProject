const REQUEST_STATUSES = Object.freeze({
  PENDING: 'pending',
  QUOTED: 'quoted',
  ACCEPTED: 'accepted',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
});

const TRANSACTION_STATUSES = Object.freeze({
  CONFIRMED: 'confirmed',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
});

const ACTIVE_TRANSACTION_STATUSES = Object.freeze([
  TRANSACTION_STATUSES.CONFIRMED,
  TRANSACTION_STATUSES.PROCESSING,
  TRANSACTION_STATUSES.COMPLETED,
]);

// Allowed transitions via PATCH /api/v1/requests/:id/status (supplier-driven)
const ALLOWED_SUPPLIER_STATUS_TRANSITIONS = Object.freeze({
  [REQUEST_STATUSES.PENDING]: [REQUEST_STATUSES.QUOTED],
  [REQUEST_STATUSES.ACCEPTED]: [REQUEST_STATUSES.PROCESSING],
  [REQUEST_STATUSES.PROCESSING]: [REQUEST_STATUSES.COMPLETED],
});

const NOTIFICATION_TYPES = Object.freeze({
  REQUEST_NEW: 'request_new',
  REQUEST_QUOTED: 'request_quoted',
  REQUEST_ACCEPTED: 'request_accepted',
  REQUEST_REJECTED: 'request_rejected',
  REQUEST_STATUS: 'request_status',
  AI_ALERT: 'ai_alert',
  WALLET_PAYMENT: 'wallet_payment',
  WALLET_SETTLEMENT: 'wallet_settlement',
  WALLET_REFUND: 'wallet_refund',
  APPROVAL_UPDATE: 'approval_update',
  APPROVAL_ESCALATED: 'approval_escalated',
});

const FORECAST_CONFIDENCE = Object.freeze({
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
  INSUFFICIENT_DATA: 'insufficient_data',
});

module.exports = {
  REQUEST_STATUSES,
  TRANSACTION_STATUSES,
  ACTIVE_TRANSACTION_STATUSES,
  ALLOWED_SUPPLIER_STATUS_TRANSITIONS,
  NOTIFICATION_TYPES,
  FORECAST_CONFIDENCE,
};
