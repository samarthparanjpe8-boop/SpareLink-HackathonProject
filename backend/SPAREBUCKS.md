# SpareBucks Wallet System — Backend Implementation Guide

> **Conversion Rule:** `1 SpareBuck (SB) = ₹1 INR = 100 paise`  
> **Arithmetic Rule:** Strictly safe integer paise for INR and whole integer SpareBucks. Zero floating-point arithmetic.  
> **Optionality:** SpareBucks is completely optional — all existing `/api/v1/*` SpareLink RFQ & AI endpoints remain unchanged.

---

## 1. Architecture & Existing-Repo Conflict Resolutions

| Requirement | Existing Repo Reality | Resolution Implemented |
| :--- | :--- | :--- |
| **Express Version** | `backend/package.json` uses `express: ^4.21.2` | Preserved Express 4.21.2 to avoid breaking existing routes/tests; zero risky major upgrade. |
| **Endpoint Prefix** | Existing API is mounted at `/api/v1/*` | Mounted SpareBucks routes strictly at `/api` (`src/app.js`) so all 19 mandated endpoints match verbatim without touching `/api/v1/*`. |
| **Purchase Approval Authority** | `ROLES` has `factory`, `supplier`, `admin` (no `employee` role; singular backend-only `admin`) | Buyers (`factory`) cannot self-approve (`403 SELF_APPROVAL_FORBIDDEN`). Approvals require `role === 'admin'` (CLI/internal JWT) or `order.assignedApproverId`. Configurable override `SPAREBUCKS_ALLOW_BUYER_SELF_APPROVAL=false` (default). |
| **MongoDB Transactions** | Atlas supports replica-set ACID sessions; default standalone `mongodb-memory-server` does not | `txHelper.js:withOptionalTransaction` detects topology (`hello.setName`), using real MongoDB ACID sessions on Atlas/replica sets and strict single-document conditional `findOneAndUpdate` guards + compensating rollbacks + unique indexes on standalone nodes. |
| **Background Processing (BullMQ/Redis)** | No Redis service configured in `package.json`, `render.yaml`, or local Windows host | Implemented a **persistent, idempotent MongoDB job queue** (`SpareBucksJob` collection) with atomic job leasing, stale-lock recovery (2 min), exponential backoff retries, dead-letter status, and a graceful interval worker (`startSpareBucksWorker` / `stopSpareBucksWorker`). Survives Render restarts without Redis. |
| **Legacy `SparePart.price`** | Existing catalog stores INR numbers (e.g., `2200`, `199.5`) | `money.js:parseInrPriceToPaise()` converts prices using exact decimal string parsing (never `price * 100` floats). |
| **Existing `Transaction` Collection** | Tied 1:1 to `SparePartRequest` for AI forecasting (`wma-ses-v1`) | Left untouched; SpareBucks uses dedicated collections so financial wallet records never pollute RFQ forecasting series. |
| **CORS Headers** | Existing `cors.js` only allowed `Content-Type`, `Authorization` | Extended `allowedHeaders` to include `Idempotency-Key`, `X-Webhook-Signature`, `X-Razorpay-Signature`, and `X-Webhook-Timestamp`. |
| **Notifications** | `NOTIFICATION_TYPES` enum covered RFQ/AI events | Added 5 additive enum values: `wallet_payment`, `wallet_settlement`, `wallet_refund`, `approval_update`, `approval_escalated`. |

---

## 2. Module Structure (`backend/src/sparebucks/`)

```text
backend/src/sparebucks/
├── constants.js                    # Integer conversion, 48h UTC hold, enums, regulatory notice
├── money.js                        # Strict safe-integer paise/SB arithmetic (zero floats)
├── crypto.js                       # AES-256-GCM bank encryption, masking, HMAC-SHA256 webhook verify
├── txHelper.js                     # Optional replica-set ACID session wrapper
├── validators.js                   # Zod validation schemas for every endpoint
├── sparebucks.controller.js        # Thin async handlers + Idempotency-Key integration
├── sparebucks.routes.js            # All 19 routes under /api with RBAC & rate limiters
├── models/
│   ├── Wallet.js                   # availableBalance, pendingBalance, reservedBalance (integer paise)
│   ├── WalletTransaction.js        # Full transaction ledger with unique idempotency/gateway keys
│   ├── PurchaseOrder.js            # Buyer/dealer/product, 48h UTC hold, approval & settlement flags
│   ├── Settlement.js               # Unique orderId settlement tracking (never fabricates live payouts)
│   ├── BankAccount.js              # AES-256-GCM encrypted accountNumber & IFSC (select: false)
│   ├── WalletLedger.js             # Immutable double-entry accounting entries (pre-hooks block mutations)
│   ├── IdempotencyKey.js           # Request deduplication & payload-hash mismatch guard (7d TTL)
│   ├── WebhookEvent.js             # Unique eventId replay/duplicate guard
│   └── SpareBucksJob.js            # Persistent background job queue
└── services/
    ├── idempotency.service.js      # Idempotent request execution wrapper
    ├── ledger.service.js           # Double-entry posting, atomic wallet updates, reconciliation
    ├── paymentGateway.service.js   # Modular adapter (sandbox + razorpay Route API)
    ├── wallet.service.js           # Wallet get/summary/transactions/add-funds/webhook confirm
    ├── purchaseOrder.service.js    # Full/partial/gateway pay, 48h UTC eligibility, approvals, preferences
    ├── bankAccount.service.js      # Encrypted CRUD, masking, verification, safe soft-delete
    ├── settlement.service.js       # Explicit dealer settlement requests & provider submission
    ├── refund.service.js           # Idempotent rejection refunds (SB + gateway clearing)
    ├── sparebucksJob.service.js    # All 6 persistent job handlers & background worker
    └── webhook.service.js          # HMAC-SHA256 verification, ±5m replay guard, event routing
```

---

## 3. Double-Entry Accounting & Immutable Ledger

Every balance movement posts a balanced batch to `WalletLedger` where **`SUM(debit) === SUM(credit)`** in integer paise:

- **Account Types:** `gateway_clearing`, `wallet_available`, `wallet_pending`, `wallet_reserved`, `bank_settlement_clearing`, `refund_clearing`.
- **Immutability:** Mongoose pre-hooks on `WalletLedger` throw on `updateOne`, `updateMany`, `findOneAndUpdate`, `replaceOne`, `deleteOne`, `deleteMany`, and `findOneAndDelete`.
- **XOR Rule:** Each ledger entry has either `debit > 0` or `credit > 0` (never both or neither).
- **Reconciliation:**
  - `GET /api/wallet/summary` executes `reconcileUserWallet(userId)`, proving `Wallet.{available,pending,reserved}Balance` match the ledger sums to the single paisa.
  - Persistent `payment_reconciliation` jobs run `reconcileGlobalLedger()`, verifying global `SUM(debit) === SUM(credit)`.

---

## 4. Complete REST API Endpoints (19 Endpoints under `/api`)

| Group | Method & Path | Auth & Role | Notes |
| :--- | :--- | :--- | :--- |
| **Wallet** | `GET /api/wallet` | `factory`, `supplier` | Lazily creates active wallet; returns integer paise + whole SB + INR string |
| | `GET /api/wallet/summary` | `factory`, `supplier` | Wallet + gateway mode (`sandbox`/`live`) + live ledger reconciliation + breakdown |
| | `GET /api/wallet/transactions` | `factory`, `supplier` | Paginated (`?type&status&orderId&page&limit`) |
| | `POST /api/wallet/add-funds` | `factory`, `supplier` | Whole-rupee `amountInPaise` or `spareBucks`; credits strictly after signed webhook |
| **Marketplace** | `POST /api/wallet/pay` | `factory`, `supplier` | Full SB, partial SB + gateway (`allowPartialPayment: true`), or pure gateway; fetches DB price; atomic stock decrement |
| | `GET /api/marketplace/orders/:orderId` | owner / dealer / approver / `admin` | Includes live server-computed `eligibilityCheck` |
| **Dealer** | `GET /api/dealer/transactions` | `supplier` | Received orders (`?approvalStatus&settlementPreference`) |
| | `GET /api/dealer/transactions/:transactionId` | `supplier` (owner) | Cross-dealer access blocked (`403`) |
| | `POST /api/dealer/transactions/:transactionId/preference` | `supplier` (owner) | Option A: `marketplace` (whole-rupee SB conversion) or Option B: `bank_settlement` |
| | `GET /api/dealer/settlements` | `supplier` | Dealer settlement history (masked bank details) |
| | `POST /api/dealer/settlements/request` | `supplier` (owner) | Explicit request; checks verified bank + 48h UTC + approved + gateway eligibility |
| **Bank Accounts** | `GET /api/bank-accounts` | `supplier` | Returns masked `accountLast4` & `maskedIFSC` only (never plaintext or ciphertext) |
| | `POST /api/bank-accounts` | `supplier` | Validates `9–18` digit account & IFSC; stores AES-256-GCM encrypted |
| | `POST /api/bank-accounts/:id/verify` | `supplier` (owner) | Sandbox structural validation (or queues RazorpayX penny-drop in live mode) |
| | `DELETE /api/bank-accounts/:id` | `supplier` (owner) | Soft-deletes; blocked (`409`) if linked to an active settlement |
| **Approvals** | `GET /api/purchase-approvals` | `factory`, `supplier`, `admin` | Scoped list (`?status&escalatedOnly`) |
| | `POST /api/purchase-approvals/:orderId/approve` | `admin` / `assignedApproverId` | Blocks buyer self-approval (`403`); saves `approvedBy`, `approvedAt` |
| | `POST /api/purchase-approvals/:orderId/reject` | `admin` / `assignedApproverId` | Locks `pending → reserved`, blocks spending/withdrawal, queues refund job, notifies both |
| **Webhook** | `POST /api/payments/webhook` | HMAC-SHA256 signature | Raw-body `timingSafeEqual` check, ±5m `X-Webhook-Timestamp` replay guard, unique `eventId` dedupe |

**Idempotency Header:** Send `Idempotency-Key: <8–128 chars>` (or body `idempotencyKey`) on `POST /api/wallet/add-funds`, `POST /api/wallet/pay`, `POST /api/dealer/transactions/:transactionId/preference`, and `POST /api/dealer/settlements/request`. Replays return `idempotentReplay: true`; payload mismatches return `409 IDEMPOTENCY_PAYLOAD_MISMATCH`.

---

## 5. Holding-Period & Eligibility Rules

Every received payment is independently evaluated server-side in UTC (`purchaseOrder.service.js:computeSettlementEligibility`):

1. **Confirmed payment** (`paymentStatus` is `captured` or `completed`).
2. **48-hour UTC holding period elapsed** (`Date.now() >= holdingEndTime`, started strictly on confirmed funds receipt).
3. **Purchase approval === `approved`** (if still `pending` after 48h, funds remain restricted and `approvalEscalated = true`; if `rejected`, funds lock in `reservedBalance` and refund job runs).
4. **Payment-provider eligibility === `true`** (`gatewaySettlementEligible`).

Never releases funds simply because 48 hours elapsed, and never auto-withdraws funds without an explicit dealer preference.

---

## 6. Persistent Background Jobs (`SpareBucksJob`)

| Job Type | Trigger | Behavior |
| :--- | :--- | :--- |
| `holding_period_check` | Enqueued on confirmed payment for `holdingEndTime` (+48h UTC) | Marks order `eligible` (notifies dealer) or restricts & escalates if approval still pending |
| `approval_deadline_check` | Enqueued on confirmed payment for +48h UTC | Flags overdue pending approvals (`approvalEscalated: true`) & notifies buyer |
| `settlement_process` | Enqueued on dealer bank settlement request | Re-verifies gates & submits to gateway (`test_submitted` in sandbox — never fabricates real bank transfer) |
| `refund_process` | Enqueued on purchase rejection | Idempotently reverses locked dealer funds to buyer SB & initiates gateway refund |
| `retry_failed_transaction` | Enqueued for failed settlement recovery | Increments `retryCount` & re-runs provider submission with bounded backoff |
| `payment_reconciliation` | On-demand / scheduled | Verifies global `WalletLedger` `SUM(debit) === SUM(credit)` |

---

## 7. Environment Variables (`backend/.env` & `backend/render.yaml`)

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PAYMENT_GATEWAY_PROVIDER` | `sandbox` | `sandbox` (clearly marked test mode) or `razorpay` |
| `RAZORPAY_KEY_ID` | `""` | Razorpay API key ID (backend-only) |
| `RAZORPAY_KEY_SECRET` | `""` | Razorpay API key secret (backend-only) |
| `SPAREBUCKS_WEBHOOK_SECRET` | Dev fallback only; **required in prod** | HMAC-SHA256 webhook verification secret |
| `SPAREBUCKS_ENCRYPTION_KEY` | Derived in dev/test only; **required in prod** | 64-char hex key (or ≥32 chars) for AES-256-GCM bank detail encryption |
| `SPAREBUCKS_ALLOW_BUYER_SELF_APPROVAL` | `false` | Keep `false` to prevent buyer self-approval |

---

## 8. Sandbox Webhook Testing & Automated Tests

```powershell
cd backend
npm run test:sparebucks   # 9 comprehensive SpareBucks suites (covering all 17+ required scenarios)
npm test                  # Existing Part 1 core platform regression suite (8 tests)
npm run test:part2        # Existing Part 2 Vitest regression suite (13 tests)
```

In `sandbox` mode, every payment initiation, top-up, refund, bank verification, and settlement record explicitly sets `isSandbox: true` and `provider: 'sandbox'`. Bank settlements stop at `test_submitted` (`TEST_MODE_NO_REAL_TRANSFER`) unless confirmed by a signed webhook or processed via a licensed live payment provider.

---

## 9. Regulatory & Compliance Notice (India / RBI)

Before launching SpareBucks with real money:
1. Validate the exact fund flow with a licensed **RBI-authorised Payment Aggregator** (e.g., Razorpay Route / Cashfree Easy Split) supporting marketplace split/delayed settlements.
2. **Do not** collect or pool customer funds inside an ordinary company bank account or build a homemade escrow mechanism.
3. Have legal/compliance counsel evaluate applicability of RBI **Prepaid Payment Instruments (PPI)** Master Directions (closed-system vs semi-closed wallet exemptions), **Payment Aggregator (PA)** guidelines, **escrow/nodal account** requirements, **KYC/AML** verification, and **TDS/GST** obligations on marketplace credits and payouts.
