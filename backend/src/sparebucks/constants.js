const PAISE_PER_SPAREBUCK = 100;
const MIN_FACTORY_SECURITY_DEPOSIT_PERCENT = 50;
const HOLDING_PERIOD_HOURS = 48;
const HOLDING_PERIOD_MS = HOLDING_PERIOD_HOURS * 60 * 60 * 1000;
const APPROVAL_DEADLINE_HOURS = 48;
const APPROVAL_DEADLINE_MS = APPROVAL_DEADLINE_HOURS * 60 * 60 * 1000;
const WEBHOOK_REPLAY_WINDOW_MS = 5 * 60 * 1000;
const CURRENCY_INR = 'INR';

const WALLET_STATUSES = Object.freeze({
  ACTIVE: 'active',
  FROZEN: 'frozen',
  CLOSED: 'closed',
});

const WALLET_TXN_TYPES = Object.freeze({
  TOP_UP: 'top_up',
  MARKETPLACE_PAYMENT: 'marketplace_payment',
  DEALER_RECEIPT: 'dealer_receipt',
  MARKETPLACE_CONVERSION: 'marketplace_conversion',
  BANK_SETTLEMENT: 'bank_settlement',
  REFUND: 'refund',
  REVERSAL: 'reversal',
  HOLD_LOCK: 'hold_lock',
  HOLD_RELEASE: 'hold_release',
});

const TXN_DIRECTIONS = Object.freeze({
  CREDIT: 'credit',
  DEBIT: 'debit',
});

const WALLET_TXN_STATUSES = Object.freeze({
  INITIATED: 'initiated',
  PENDING: 'pending',
  HELD: 'held',
  COMPLETED: 'completed',
  FAILED: 'failed',
  REVERSED: 'reversed',
  REFUNDED: 'refunded',
  LOCKED: 'locked',
});

const PURCHASE_APPROVAL_STATUSES = Object.freeze({
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
});

const PAYMENT_STATUSES = Object.freeze({
  INITIATED: 'initiated',
  PENDING: 'pending',
  CAPTURED: 'captured',
  FAILED: 'failed',
  REFUND_PENDING: 'refund_pending',
  REFUNDED: 'refunded',
  COMPLETED: 'completed',
});

const DEALER_SETTLEMENT_PREFERENCES = Object.freeze({
  UNSELECTED: 'unselected',
  MARKETPLACE: 'marketplace',
  BANK_SETTLEMENT: 'bank_settlement',
});

const RESERVATION_STATUSES = Object.freeze({
  NONE: 'none',
  HELD: 'held',
  RELEASED: 'released',
  LOCKED: 'locked',
  REFUNDED: 'refunded',
  SETTLED: 'settled',
});

const SETTLEMENT_METHODS = Object.freeze({
  MARKETPLACE: 'marketplace',
  BANK_TRANSFER: 'bank_transfer',
});

const SETTLEMENT_STATUSES = Object.freeze({
  PENDING: 'pending',
  PROCESSING: 'processing',
  TEST_SUBMITTED: 'test_submitted',
  COMPLETED: 'completed',
  FAILED: 'failed',
  REVERSED: 'reversed',
});

const BANK_VERIFICATION_STATUSES = Object.freeze({
  UNVERIFIED: 'unverified',
  PENDING: 'pending',
  VERIFIED: 'verified',
  FAILED: 'failed',
});

const LEDGER_ACCOUNT_TYPES = Object.freeze({
  GATEWAY_CLEARING: 'gateway_clearing',
  WALLET_AVAILABLE: 'wallet_available',
  WALLET_PENDING: 'wallet_pending',
  WALLET_RESERVED: 'wallet_reserved',
  BANK_SETTLEMENT_CLEARING: 'bank_settlement_clearing',
  REFUND_CLEARING: 'refund_clearing',
});

const LEDGER_REFERENCE_TYPES = Object.freeze({
  PURCHASE_ORDER: 'purchase_order',
  TOP_UP: 'top_up',
  SETTLEMENT: 'settlement',
  REFUND: 'refund',
  PREFERENCE_CONVERSION: 'preference_conversion',
  APPROVAL_LOCK: 'approval_lock',
  RECONCILIATION: 'reconciliation',
});

const JOB_TYPES = Object.freeze({
  HOLDING_PERIOD_CHECK: 'holding_period_check',
  APPROVAL_DEADLINE_CHECK: 'approval_deadline_check',
  SETTLEMENT_PROCESS: 'settlement_process',
  REFUND_PROCESS: 'refund_process',
  RETRY_FAILED_TRANSACTION: 'retry_failed_transaction',
  PAYMENT_RECONCILIATION: 'payment_reconciliation',
});

const JOB_STATUSES = Object.freeze({
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  DEAD_LETTER: 'dead_letter',
});

const GATEWAY_PROVIDERS = Object.freeze({
  SANDBOX: 'sandbox',
  RAZORPAY: 'razorpay',
});

const REGULATORY_NOTICE =
  'SpareBucks is a marketplace credit and settlement tracking module. Before real-money launch, validate payment aggregation, PPI/stored-value, nodal/escrow, and delayed settlement flows with your licensed payment provider and legal/RBI compliance advisors.';

module.exports = {
  PAISE_PER_SPAREBUCK,
  MIN_FACTORY_SECURITY_DEPOSIT_PERCENT,
  HOLDING_PERIOD_HOURS,
  HOLDING_PERIOD_MS,
  APPROVAL_DEADLINE_HOURS,
  APPROVAL_DEADLINE_MS,
  WEBHOOK_REPLAY_WINDOW_MS,
  CURRENCY_INR,
  WALLET_STATUSES,
  WALLET_TXN_TYPES,
  TXN_DIRECTIONS,
  WALLET_TXN_STATUSES,
  PURCHASE_APPROVAL_STATUSES,
  PAYMENT_STATUSES,
  DEALER_SETTLEMENT_PREFERENCES,
  RESERVATION_STATUSES,
  SETTLEMENT_METHODS,
  SETTLEMENT_STATUSES,
  BANK_VERIFICATION_STATUSES,
  LEDGER_ACCOUNT_TYPES,
  LEDGER_REFERENCE_TYPES,
  JOB_TYPES,
  JOB_STATUSES,
  GATEWAY_PROVIDERS,
  REGULATORY_NOTICE,
};
