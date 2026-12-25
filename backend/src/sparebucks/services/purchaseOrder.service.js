const mongoose = require('mongoose');
const AppError = require('../../utils/AppError');
const { parsePagination, buildPaginationMeta } = require('../../utils/pagination');
const { createNotification } = require('../../services/notification.service');
const { NOTIFICATION_TYPES } = require('../../constants/statuses');
const PurchaseOrder = require('../models/PurchaseOrder');
const WalletTransaction = require('../models/WalletTransaction');
const {
  HOLDING_PERIOD_MS,
  APPROVAL_DEADLINE_MS,
  WALLET_TXN_TYPES,
  TXN_DIRECTIONS,
  WALLET_TXN_STATUSES,
  PURCHASE_APPROVAL_STATUSES,
  PAYMENT_STATUSES,
  DEALER_SETTLEMENT_PREFERENCES,
  RESERVATION_STATUSES,
  LEDGER_ACCOUNT_TYPES,
  LEDGER_REFERENCE_TYPES,
  JOB_TYPES,
} = require('../constants');
const {
  parseInrPriceToPaise,
  safeMultiplyPaise,
  spareBucksToPaise,
  paiseToSpareBucksFloor,
  assertNonNegativeIntegerPaise,
  computeMinSecurityDepositPaise,
  computeMinSecurityDepositWholeRupeePaise,
  formatPaiseAsInrString,
} = require('../money');
const { generateId } = require('../crypto');
const { withOptionalTransaction, withSession } = require('../txHelper');
const { ensureWallet, postDoubleEntry } = require('./ledger.service');
const paymentGateway = require('./paymentGateway.service');
const { enqueueJob } = require('./sparebucksJob.service');

/**
 * Independently evaluates whether a purchase order's funds are eligible for dealer
 * marketplace conversion or bank settlement using UTC timestamps and ALL mandatory gates:
 *   1. Confirmed payment (captured / completed)
 *   2. 48-hour UTC holding period elapsed (now >= holdingEndTime)
 *   3. Purchase approval === 'approved'
 *   4. Payment provider settlement eligibility === true
 */
function computeSettlementEligibility(order, now = new Date()) {
  if (!order) return { eligible: false, state: 'not_started', reasons: ['Order not found'] };

  if (order.reservationStatus === RESERVATION_STATUSES.REFUNDED || order.paymentStatus === PAYMENT_STATUSES.REFUNDED) {
    return { eligible: false, state: 'refunded', reasons: ['Order has been refunded'] };
  }
  if (order.reservationStatus === RESERVATION_STATUSES.SETTLED) {
    return { eligible: false, state: 'settled', reasons: ['Funds already settled'] };
  }
  if (order.settlementEligibility === 'converted_marketplace') {
    return { eligible: false, state: 'converted_marketplace', reasons: ['Already converted to marketplace balance'] };
  }
  if (order.settlementEligibility === 'settlement_requested') {
    return { eligible: false, state: 'settlement_requested', reasons: ['Bank settlement already requested'] };
  }
  if (order.purchaseApprovalStatus === PURCHASE_APPROVAL_STATUSES.REJECTED) {
    return {
      eligible: false,
      state: 'restricted_rejected',
      reasons: ['Purchase approval was rejected; funds are locked pending refund/reversal'],
    };
  }
  if (![PAYMENT_STATUSES.CAPTURED, PAYMENT_STATUSES.COMPLETED].includes(order.paymentStatus)) {
    return { eligible: false, state: 'not_started', reasons: ['Payment has not been confirmed by gateway'] };
  }

  const reasons = [];
  const holdingEnd = order.holdingEndTime ? new Date(order.holdingEndTime) : null;
  const holdingElapsed = Boolean(holdingEnd && now.getTime() >= holdingEnd.getTime());

  if (!holdingElapsed) {
    reasons.push(
      holdingEnd
        ? `48-hour holding period ends at ${holdingEnd.toISOString()}`
        : '48-hour holding period has not started'
    );
  }
  if (order.purchaseApprovalStatus !== PURCHASE_APPROVAL_STATUSES.APPROVED) {
    reasons.push('Purchase approval is still pending');
  }
  if (!order.gatewaySettlementEligible) {
    reasons.push('Payment provider has not marked this payment eligible for settlement');
  }

  if (reasons.length > 0) {
    const state =
      !holdingElapsed
        ? 'holding'
        : order.purchaseApprovalStatus === PURCHASE_APPROVAL_STATUSES.PENDING
          ? 'awaiting_approval'
          : 'holding';
    return {
      eligible: false,
      state,
      holdingElapsed,
      remainingHoldMs: holdingEnd ? Math.max(0, holdingEnd.getTime() - now.getTime()) : HOLDING_PERIOD_MS,
      reasons,
    };
  }

  return {
    eligible: true,
    state: 'eligible',
    holdingElapsed: true,
    remainingHoldMs: 0,
    reasons: [],
  };
}

function serializeOrder(order, now = new Date()) {
  const plain = typeof order.toJSON === 'function' ? order.toJSON() : { ...order };
  const eligibility = computeSettlementEligibility(plain, now);
  return {
    ...plain,
    eligibilityCheck: eligibility,
  };
}

async function resolveProductAndDealer(productId, quantity, buyerId) {
  const SparePart = mongoose.model('SparePart');
  const SupplierProfile = mongoose.model('SupplierProfile');

  const part = await SparePart.findById(productId).lean();
  if (!part || part.isActive === false) {
    throw new AppError('Product not found or inactive', 404, 'PRODUCT_NOT_FOUND');
  }
  if (part.minimumOrderQuantity && quantity < part.minimumOrderQuantity) {
    throw new AppError(
      `Quantity must be at least minimum order quantity (${part.minimumOrderQuantity})`,
      400,
      'BELOW_MOQ'
    );
  }
  if (typeof part.availableQuantity === 'number' && part.availableQuantity < quantity) {
    throw new AppError(
      `Insufficient product stock (available: ${part.availableQuantity})`,
      409,
      'OUT_OF_STOCK'
    );
  }

  const supplierProfile = await SupplierProfile.findById(part.supplierId).lean();
  if (!supplierProfile?.userId) {
    throw new AppError('Product dealer account not found', 404, 'DEALER_NOT_FOUND');
  }
  if (String(supplierProfile.userId) === String(buyerId)) {
    throw new AppError('Buyers cannot purchase their own listed products', 400, 'SELF_PURCHASE_NOT_ALLOWED');
  }

  const unitPriceInPaise = parseInrPriceToPaise(part.price);
  const amountInPaise = safeMultiplyPaise(unitPriceInPaise, quantity);
  return { part, dealerId: supplierProfile.userId, unitPriceInPaise, amountInPaise };
}

/**
 * Initiates a marketplace purchase order using full SpareBucks, partial SpareBucks + gateway,
 * or pure payment gateway. Always fetches authoritative price & balance from MongoDB.
 */
async function payMarketplaceOrder({ buyerId, buyerRole, payload, idempotencyKey }) {
  const { part, dealerId, unitPriceInPaise, amountInPaise } = await resolveProductAndDealer(
    payload.productId,
    payload.quantity,
    buyerId
  );

  const buyerWallet = await ensureWallet(buyerId);
  const orderId = generateId('ORD');
  const isFactoryBuyer = buyerRole === 'factory';
  const minSecurityDepositPaise = isFactoryBuyer
    ? computeMinSecurityDepositPaise(amountInPaise)
    : 0;
  const minSecurityDepositWholeRupeePaise = isFactoryBuyer
    ? computeMinSecurityDepositWholeRupeePaise(amountInPaise)
    : 0;

  let walletPaidInPaise = 0;
  let gatewayAmountInPaise = amountInPaise;
  let spareBucksAmount = 0;

  if (payload.useSpareBucks) {
    const requestedSb =
      payload.spareBucksToUse !== undefined
        ? payload.spareBucksToUse
        : paiseToSpareBucksFloor(amountInPaise);

    const requestedPaise = spareBucksToPaise(requestedSb);
    if (requestedPaise > amountInPaise) {
      throw new AppError(
        'spareBucksToUse cannot exceed total order amount',
        400,
        'EXCESS_SPAREBUCKS'
      );
    }

    if (payload.allowPartialPayment) {
      const maxWholeRupeeFromWallet = paiseToSpareBucksFloor(buyerWallet.availableBalance) * 100;
      const affordable = Math.min(requestedPaise, maxWholeRupeeFromWallet);
      // Factory trust-deposit rule: at least 50% of order total must be deposited/locked from wallet
      if (isFactoryBuyer) {
        if (requestedPaise < minSecurityDepositWholeRupeePaise && requestedPaise < amountInPaise) {
          throw new AppError(
            `Factory security deposit must be at least 50% of the total order amount (minimum ₹${formatPaiseAsInrString(minSecurityDepositWholeRupeePaise)} / ${paiseToSpareBucksFloor(minSecurityDepositWholeRupeePaise)} SB).`,
            400,
            'SECURITY_DEPOSIT_MINIMUM_REQUIRED',
            {
              orderAmountInPaise: amountInPaise,
              requiredMinDepositPaise: minSecurityDepositWholeRupeePaise,
              requiredMinDepositSB: paiseToSpareBucksFloor(minSecurityDepositWholeRupeePaise),
              currentAvailablePaise: buyerWallet.availableBalance,
            }
          );
        }
        if (affordable < minSecurityDepositWholeRupeePaise && affordable < amountInPaise) {
          throw new AppError(
            `Insufficient wallet balance for the 50% factory security deposit. Minimum required: ₹${formatPaiseAsInrString(minSecurityDepositWholeRupeePaise)} (${paiseToSpareBucksFloor(minSecurityDepositWholeRupeePaise)} SB).`,
            400,
            'SECURITY_DEPOSIT_MINIMUM_REQUIRED',
            {
              orderAmountInPaise: amountInPaise,
              requiredMinDepositPaise: minSecurityDepositWholeRupeePaise,
              requiredMinDepositSB: paiseToSpareBucksFloor(minSecurityDepositWholeRupeePaise),
              currentAvailablePaise: buyerWallet.availableBalance,
            }
          );
        }
      }
      walletPaidInPaise = affordable;
      gatewayAmountInPaise = amountInPaise - walletPaidInPaise;
      spareBucksAmount = walletPaidInPaise / 100;
    } else {
      if (requestedPaise !== amountInPaise) {
        throw new AppError(
          'Order requires full payment or allowPartialPayment: true (whole-rupee SB credits only)',
          400,
          'PARTIAL_PAYMENT_DISABLED'
        );
      }
      if (buyerWallet.availableBalance < amountInPaise) {
        throw new AppError(
          'Insufficient SpareBucks balance for this purchase',
          409,
          'INSUFFICIENT_BALANCE'
        );
      }
      walletPaidInPaise = amountInPaise;
      gatewayAmountInPaise = 0;
      spareBucksAmount = walletPaidInPaise / 100;
    }
  }

  // Branch A: Full SpareBucks settlement (no external gateway payment pending)
  if (gatewayAmountInPaise === 0) {
    return withOptionalTransaction(async (session) => {
      const now = new Date();
      const holdingEndTime = new Date(now.getTime() + HOLDING_PERIOD_MS);
      const buyerTxnId = generateId('WTX');
      const dealerTxnId = generateId('WTX');
      const gatewayConfig = paymentGateway.getGatewayConfig();

      // Atomic stock decrement guard
      const SparePart = mongoose.model('SparePart');
      const stockUpdated = await SparePart.findOneAndUpdate(
        { _id: part._id, isActive: true, availableQuantity: { $gte: payload.quantity } },
        { $inc: { availableQuantity: -payload.quantity } },
        withSession({ new: true }, session)
      );
      if (!stockUpdated) {
        throw new AppError('Insufficient product stock', 409, 'OUT_OF_STOCK');
      }

      const order = await PurchaseOrder.create(
        [
          {
            orderId,
            buyerId,
            dealerId,
            productId: part._id,
            quantity: payload.quantity,
            unitPriceInPaise,
            amountInPaise,
            spareBucksAmount,
            walletPaidInPaise,
            gatewayAmountInPaise: 0,
            securityDepositInPaise: isFactoryBuyer ? walletPaidInPaise : 0,
            minimumSecurityDepositInPaise: minSecurityDepositWholeRupeePaise,
            purchaseApprovalStatus: PURCHASE_APPROVAL_STATUSES.PENDING,
            assignedApproverId: payload.assignedApproverId,
            paymentStatus: PAYMENT_STATUSES.CAPTURED,
            dealerSettlementPreference: DEALER_SETTLEMENT_PREFERENCES.UNSELECTED,
            holdingStartTime: now,
            holdingEndTime,
            gatewaySettlementEligible: true,
            settlementEligibility: 'holding',
            reservationStatus: RESERVATION_STATUSES.HELD,
            provider: gatewayConfig.provider,
            isSandbox: gatewayConfig.isSandbox,
            idempotencyKey,
            buyerTransactionId: buyerTxnId,
            dealerTransactionId: dealerTxnId,
          },
        ],
        withSession({}, session)
      ).then((docs) => docs[0]);

      await postDoubleEntry({
        transactionId: buyerTxnId,
        referenceType: LEDGER_REFERENCE_TYPES.PURCHASE_ORDER,
        referenceId: orderId,
        session,
        entries: [
          {
            userId: buyerId,
            accountType: LEDGER_ACCOUNT_TYPES.WALLET_AVAILABLE,
            debit: walletPaidInPaise,
            credit: 0,
            note: `Buyer paid ${spareBucksAmount} SB for order ${orderId}`,
          },
          {
            userId: dealerId,
            accountType: LEDGER_ACCOUNT_TYPES.WALLET_PENDING,
            debit: 0,
            credit: walletPaidInPaise,
            note: `Dealer receipt held for 48h + purchase approval on order ${orderId}`,
          },
        ],
      });

      await WalletTransaction.insertMany(
        [
          {
            transactionId: buyerTxnId,
            userId: buyerId,
            counterpartyUserId: dealerId,
            orderId,
            amountInPaise,
            spareBucks: spareBucksAmount,
            transactionType: WALLET_TXN_TYPES.MARKETPLACE_PAYMENT,
            direction: TXN_DIRECTIONS.DEBIT,
            status: WALLET_TXN_STATUSES.COMPLETED,
            provider: gatewayConfig.provider,
            isSandbox: gatewayConfig.isSandbox,
            idempotencyKey,
            description: `Paid ${spareBucksAmount} SB for ${payload.quantity}x ${part.name}`,
          },
          {
            transactionId: dealerTxnId,
            userId: dealerId,
            counterpartyUserId: buyerId,
            orderId,
            amountInPaise,
            spareBucks: spareBucksAmount,
            transactionType: WALLET_TXN_TYPES.DEALER_RECEIPT,
            direction: TXN_DIRECTIONS.CREDIT,
            status: WALLET_TXN_STATUSES.HELD,
            provider: gatewayConfig.provider,
            isSandbox: gatewayConfig.isSandbox,
            description: `Received ${spareBucksAmount} SB for order ${orderId} (held 48h + approval)`,
          },
        ],
        withSession({ ordered: true }, session)
      );

      await enqueueJob({
        type: JOB_TYPES.HOLDING_PERIOD_CHECK,
        idempotencyKey: `holding:${orderId}`,
        payload: { orderId },
        nextRunAt: holdingEndTime,
        session,
      });
      await enqueueJob({
        type: JOB_TYPES.APPROVAL_DEADLINE_CHECK,
        idempotencyKey: `approval_deadline:${orderId}`,
        payload: { orderId },
        nextRunAt: new Date(now.getTime() + APPROVAL_DEADLINE_MS),
        session,
      });

      await createNotification({
        userId: dealerId,
        type: NOTIFICATION_TYPES.WALLET_PAYMENT,
        title: 'New SpareBucks Order Received',
        message: `Order ${orderId} (${spareBucksAmount} SB) is confirmed and in the 48-hour holding period pending approval.`,
        link: '/supplier/transactions',
      });

      return {
        order: serializeOrder(order, now),
        paymentRequired: false,
        paymentSession: null,
      };
    });
  }

  // Branch B: Pure gateway or Partial SpareBucks + gateway payment
  const gatewayOrder = await paymentGateway.initiatePayment({
    orderId,
    amountInPaise: gatewayAmountInPaise,
    currency: 'INR',
    notes: {
      purpose: 'marketplace_order',
      orderId,
      buyerId: String(buyerId),
      dealerId: String(dealerId),
      walletPaidInPaise,
    },
  });

  return withOptionalTransaction(async (session) => {
    const buyerTxnId = generateId('WTX');
    const order = await PurchaseOrder.create(
      [
        {
          orderId,
          buyerId,
          dealerId,
          productId: part._id,
          quantity: payload.quantity,
          unitPriceInPaise,
          amountInPaise,
          spareBucksAmount,
          walletPaidInPaise,
          gatewayAmountInPaise,
          securityDepositInPaise: isFactoryBuyer ? walletPaidInPaise : 0,
          minimumSecurityDepositInPaise: minSecurityDepositWholeRupeePaise,
          purchaseApprovalStatus: PURCHASE_APPROVAL_STATUSES.PENDING,
          assignedApproverId: payload.assignedApproverId,
          paymentStatus: PAYMENT_STATUSES.INITIATED,
          dealerSettlementPreference: DEALER_SETTLEMENT_PREFERENCES.UNSELECTED,
          settlementEligibility: 'not_started',
          reservationStatus: walletPaidInPaise > 0 ? RESERVATION_STATUSES.HELD : RESERVATION_STATUSES.NONE,
          provider: gatewayOrder.provider,
          isSandbox: gatewayOrder.isSandbox,
          gatewayOrderId: gatewayOrder.gatewayOrderId,
          idempotencyKey,
          buyerTransactionId: buyerTxnId,
        },
      ],
      withSession({}, session)
    ).then((docs) => docs[0]);

    if (walletPaidInPaise > 0) {
      await postDoubleEntry({
        transactionId: buyerTxnId,
        referenceType: LEDGER_REFERENCE_TYPES.PURCHASE_ORDER,
        referenceId: orderId,
        session,
        entries: [
          {
            userId: buyerId,
            accountType: LEDGER_ACCOUNT_TYPES.WALLET_AVAILABLE,
            debit: walletPaidInPaise,
            credit: 0,
            note: `Reserved ${spareBucksAmount} SB for partial-pay order ${orderId}`,
          },
          {
            userId: buyerId,
            accountType: LEDGER_ACCOUNT_TYPES.WALLET_RESERVED,
            debit: 0,
            credit: walletPaidInPaise,
            note: `Awaiting gateway payment confirmation for order ${orderId}`,
          },
        ],
      });
    }

    await WalletTransaction.create(
      [
        {
          transactionId: buyerTxnId,
          userId: buyerId,
          counterpartyUserId: dealerId,
          orderId,
          amountInPaise,
          spareBucks: spareBucksAmount,
          transactionType: WALLET_TXN_TYPES.MARKETPLACE_PAYMENT,
          direction: TXN_DIRECTIONS.DEBIT,
          status: WALLET_TXN_STATUSES.INITIATED,
          provider: gatewayOrder.provider,
          isSandbox: gatewayOrder.isSandbox,
          gatewayReference: gatewayOrder.gatewayOrderId,
          idempotencyKey,
          description: `Order ${orderId} awaiting gateway confirmation (${gatewayAmountInPaise} paise due)`,
          metadata: {
            gatewayOrderId: gatewayOrder.gatewayOrderId,
            walletPaidInPaise,
            gatewayAmountInPaise,
          },
        },
      ],
      withSession({}, session)
    );

    return {
      order: serializeOrder(order),
      paymentRequired: true,
      paymentSession: gatewayOrder,
      note: 'Order payment is initiated. Holding timer starts ONLY after verified server-side gateway confirmation.',
    };
  });
}

/**
 * Confirms gateway portion of a marketplace order strictly from a verified webhook.
 * Starts the 48-hour UTC holding timer here (never before gateway confirmation).
 */
async function confirmOrderPaymentFromWebhook({
  gatewayOrderId,
  gatewayPaymentId,
  amountInPaise,
  settlementEligible = true,
}) {
  return withOptionalTransaction(async (session) => {
    const existing = await PurchaseOrder.findOne({ gatewayOrderId }, null, withSession({}, session));
    if (!existing) {
      throw new AppError('Purchase order not found for gatewayOrderId', 404, 'ORDER_NOT_FOUND');
    }
    if ([PAYMENT_STATUSES.CAPTURED, PAYMENT_STATUSES.COMPLETED].includes(existing.paymentStatus)) {
      return { duplicate: true, order: serializeOrder(existing) };
    }
    if (amountInPaise !== undefined && amountInPaise !== existing.gatewayAmountInPaise) {
      throw new AppError(
        `Order payment mismatch: expected ${existing.gatewayAmountInPaise} paise, got ${amountInPaise}`,
        400,
        'AMOUNT_MISMATCH'
      );
    }

    const now = new Date();
    const holdingEndTime = new Date(now.getTime() + HOLDING_PERIOD_MS);
    const dealerTxnId = generateId('WTX');

    const updatedOrder = await PurchaseOrder.findOneAndUpdate(
      {
        _id: existing._id,
        paymentStatus: { $in: [PAYMENT_STATUSES.INITIATED, PAYMENT_STATUSES.PENDING] },
      },
      {
        $set: {
          paymentStatus: PAYMENT_STATUSES.CAPTURED,
          gatewayPaymentId,
          holdingStartTime: now,
          holdingEndTime,
          gatewaySettlementEligible: Boolean(settlementEligible),
          settlementEligibility: 'holding',
          reservationStatus: RESERVATION_STATUSES.HELD,
          dealerTransactionId: dealerTxnId,
        },
      },
      withSession({ new: true }, session)
    );

    if (!updatedOrder) {
      const reloaded = await PurchaseOrder.findById(existing._id, null, withSession({}, session));
      return { duplicate: true, order: serializeOrder(reloaded) };
    }

    const ledgerEntries = [
      {
        userId: updatedOrder.buyerId,
        accountType: LEDGER_ACCOUNT_TYPES.GATEWAY_CLEARING,
        debit: updatedOrder.gatewayAmountInPaise,
        credit: 0,
        note: `Gateway confirmed payment ${gatewayPaymentId} for order ${updatedOrder.orderId}`,
      },
    ];
    if (updatedOrder.walletPaidInPaise > 0) {
      ledgerEntries.push({
        userId: updatedOrder.buyerId,
        accountType: LEDGER_ACCOUNT_TYPES.WALLET_RESERVED,
        debit: updatedOrder.walletPaidInPaise,
        credit: 0,
        note: `Released buyer reserved SB for confirmed order ${updatedOrder.orderId}`,
      });
    }
    ledgerEntries.push({
      userId: updatedOrder.dealerId,
      accountType: LEDGER_ACCOUNT_TYPES.WALLET_PENDING,
      debit: 0,
      credit: updatedOrder.amountInPaise,
      note: `Dealer receipt held for 48h + purchase approval on order ${updatedOrder.orderId}`,
    });

    await postDoubleEntry({
      transactionId: dealerTxnId,
      referenceType: LEDGER_REFERENCE_TYPES.PURCHASE_ORDER,
      referenceId: updatedOrder.orderId,
      session,
      entries: ledgerEntries,
    });

    await WalletTransaction.updateOne(
      { transactionId: updatedOrder.buyerTransactionId },
      {
        $set: {
          status: WALLET_TXN_STATUSES.COMPLETED,
          gatewayReference: gatewayPaymentId,
          'metadata.confirmedAt': now.toISOString(),
        },
      },
      withSession({}, session)
    );

    await WalletTransaction.create(
      [
        {
          transactionId: dealerTxnId,
          userId: updatedOrder.dealerId,
          counterpartyUserId: updatedOrder.buyerId,
          orderId: updatedOrder.orderId,
          amountInPaise: updatedOrder.amountInPaise,
          spareBucks: paiseToSpareBucksFloor(updatedOrder.amountInPaise),
          transactionType: WALLET_TXN_TYPES.DEALER_RECEIPT,
          direction: TXN_DIRECTIONS.CREDIT,
          status: WALLET_TXN_STATUSES.HELD,
          provider: updatedOrder.provider,
          isSandbox: updatedOrder.isSandbox,
          gatewayReference: gatewayPaymentId,
          description: `Dealer received order ${updatedOrder.orderId} (held 48h + approval)`,
        },
      ],
      withSession({}, session)
    );

    // Decrement product stock atomically (if still available)
    const SparePart = mongoose.model('SparePart');
    await SparePart.findOneAndUpdate(
      { _id: updatedOrder.productId, availableQuantity: { $gte: updatedOrder.quantity } },
      { $inc: { availableQuantity: -updatedOrder.quantity } },
      withSession({}, session)
    );

    await enqueueJob({
      type: JOB_TYPES.HOLDING_PERIOD_CHECK,
      idempotencyKey: `holding:${updatedOrder.orderId}`,
      payload: { orderId: updatedOrder.orderId },
      nextRunAt: holdingEndTime,
      session,
    });
    await enqueueJob({
      type: JOB_TYPES.APPROVAL_DEADLINE_CHECK,
      idempotencyKey: `approval_deadline:${updatedOrder.orderId}`,
      payload: { orderId: updatedOrder.orderId },
      nextRunAt: new Date(now.getTime() + APPROVAL_DEADLINE_MS),
      session,
    });

    await createNotification({
      userId: updatedOrder.dealerId,
      type: NOTIFICATION_TYPES.WALLET_PAYMENT,
      title: 'Payment Confirmed — Holding Period Started',
      message: `Gateway confirmed order ${updatedOrder.orderId}. Funds are held for 48 hours pending purchase approval.`,
      link: '/supplier/transactions',
    });

    return { duplicate: false, order: serializeOrder(updatedOrder, now) };
  });
}

async function failOrderPaymentFromWebhook({ gatewayOrderId, reason }) {
  return withOptionalTransaction(async (session) => {
    const existing = await PurchaseOrder.findOne({ gatewayOrderId }, null, withSession({}, session));
    if (!existing) return { updated: false };
    if (existing.paymentStatus !== PAYMENT_STATUSES.INITIATED && existing.paymentStatus !== PAYMENT_STATUSES.PENDING) {
      return { updated: false, order: serializeOrder(existing) };
    }

    const updated = await PurchaseOrder.findOneAndUpdate(
      {
        _id: existing._id,
        paymentStatus: { $in: [PAYMENT_STATUSES.INITIATED, PAYMENT_STATUSES.PENDING] },
      },
      {
        $set: {
          paymentStatus: PAYMENT_STATUSES.FAILED,
          reservationStatus: RESERVATION_STATUSES.RELEASED,
          settlementEligibility: 'not_started',
        },
      },
      withSession({ new: true }, session)
    );
    if (!updated) return { updated: false };

    if (updated.walletPaidInPaise > 0) {
      await postDoubleEntry({
        transactionId: generateId('WTX'),
        referenceType: LEDGER_REFERENCE_TYPES.RECONCILIATION,
        referenceId: updated.orderId,
        session,
        entries: [
          {
            userId: updated.buyerId,
            accountType: LEDGER_ACCOUNT_TYPES.WALLET_RESERVED,
            debit: updated.walletPaidInPaise,
            credit: 0,
            note: `Release reserved SB after failed gateway payment on ${updated.orderId}`,
          },
          {
            userId: updated.buyerId,
            accountType: LEDGER_ACCOUNT_TYPES.WALLET_AVAILABLE,
            debit: 0,
            credit: updated.walletPaidInPaise,
            note: `Returned reserved SB to buyer available balance (${reason || 'gateway failure'})`,
          },
        ],
      });
    }

    await WalletTransaction.updateOne(
      { transactionId: updated.buyerTransactionId },
      { $set: { status: WALLET_TXN_STATUSES.FAILED, 'metadata.failureReason': reason || 'Payment failed' } },
      withSession({}, session)
    );

    return { updated: true, order: serializeOrder(updated) };
  });
}

async function getOrderByIdForUser({ orderId, user }) {
  const order = await PurchaseOrder.findOne({ orderId })
    .populate('productId', 'name partNumber manufacturer componentCategory price')
    .lean();
  if (!order) {
    throw new AppError('Marketplace order not found', 404, 'ORDER_NOT_FOUND');
  }
  const isBuyer = String(order.buyerId) === String(user._id);
  const isDealer = String(order.dealerId) === String(user._id);
  const isApprover = order.assignedApproverId && String(order.assignedApproverId) === String(user._id);
  if (!isBuyer && !isDealer && !isApprover && user.role !== 'admin') {
    throw new AppError('Not authorised to view this order', 403, 'FORBIDDEN');
  }
  return serializeOrder(order);
}

async function listDealerTransactions({ dealerId, query = {} }) {
  const { page, limit, skip } = parsePagination(query, 20, 100);
  const filter = { userId: dealerId, transactionType: WALLET_TXN_TYPES.DEALER_RECEIPT };
  const [txns, total] = await Promise.all([
    WalletTransaction.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    WalletTransaction.countDocuments(filter),
  ]);

  const orderIds = txns.map((t) => t.orderId).filter(Boolean);
  const orders = await PurchaseOrder.find({ orderId: { $in: orderIds }, dealerId }).lean();
  const orderMap = new Map(orders.map((o) => [o.orderId, serializeOrder(o)]));

  let data = txns.map((t) => ({
    transaction: t,
    order: t.orderId ? orderMap.get(t.orderId) || null : null,
  }));
  if (query.approvalStatus) {
    data = data.filter((row) => row.order?.purchaseApprovalStatus === query.approvalStatus);
  }
  if (query.settlementPreference) {
    data = data.filter((row) => row.order?.dealerSettlementPreference === query.settlementPreference);
  }

  return {
    pagination: buildPaginationMeta(total, page, limit),
    data,
  };
}

async function getDealerTransactionDetail({ dealerId, transactionId }) {
  const txn = await WalletTransaction.findOne({ transactionId }).lean();
  if (!txn) {
    throw new AppError('Dealer transaction not found', 404, 'TXN_NOT_FOUND');
  }
  if (String(txn.userId) !== String(dealerId)) {
    throw new AppError('Not authorised to view another dealer transaction', 403, 'FORBIDDEN');
  }
  const order = txn.orderId ? await PurchaseOrder.findOne({ orderId: txn.orderId, dealerId }).lean() : null;
  return {
    transaction: txn,
    order: order ? serializeOrder(order) : null,
  };
}

/**
 * Dealer chooses between Option A (marketplace) or Option B (bank_settlement)
 * ONLY after ALL eligibility conditions pass.
 */
async function setDealerSettlementPreference({ dealerId, transactionId, preference, bankAccountId, idempotencyKey }) {
  const txn = await WalletTransaction.findOne({
    transactionId,
    transactionType: WALLET_TXN_TYPES.DEALER_RECEIPT,
  });
  if (!txn) {
    throw new AppError('Dealer transaction not found', 404, 'TXN_NOT_FOUND');
  }
  if (String(txn.userId) !== String(dealerId)) {
    throw new AppError('Not authorised to configure another dealer transaction', 403, 'FORBIDDEN');
  }

  const order = await PurchaseOrder.findOne({ orderId: txn.orderId, dealerId });
  if (!order) {
    throw new AppError('Associated purchase order not found', 404, 'ORDER_NOT_FOUND');
  }

  if (order.dealerSettlementPreference !== DEALER_SETTLEMENT_PREFERENCES.UNSELECTED) {
    throw new AppError(
      `Settlement preference already chosen as '${order.dealerSettlementPreference}'`,
      409,
      'PREFERENCE_ALREADY_SET'
    );
  }

  const eligibility = computeSettlementEligibility(order);
  if (!eligibility.eligible) {
    throw new AppError(
      `Transaction is not eligible yet: ${eligibility.reasons.join('; ')}`,
      409,
      'NOT_ELIGIBLE_FOR_SETTLEMENT',
      { reasons: eligibility.reasons, state: eligibility.state }
    );
  }

  if (preference === DEALER_SETTLEMENT_PREFERENCES.MARKETPLACE) {
    // Convert whole-rupee portion (or full amount if divisible by 100) into spendable SB
    assertNonNegativeIntegerPaise(order.amountInPaise, 'amountInPaise');
    if (order.amountInPaise % 100 !== 0) {
      throw new AppError(
        'Marketplace SpareBucks conversion requires a whole-rupee multiple of 100 paise; choose bank_settlement instead',
        400,
        'WHOLE_RUPEE_REQUIRED'
      );
    }

    return withOptionalTransaction(async (session) => {
      const updatedOrder = await PurchaseOrder.findOneAndUpdate(
        {
          _id: order._id,
          dealerId,
          dealerSettlementPreference: DEALER_SETTLEMENT_PREFERENCES.UNSELECTED,
          purchaseApprovalStatus: PURCHASE_APPROVAL_STATUSES.APPROVED,
        },
        {
          $set: {
            dealerSettlementPreference: DEALER_SETTLEMENT_PREFERENCES.MARKETPLACE,
            preferenceSelectedAt: new Date(),
            settlementEligibility: 'converted_marketplace',
            reservationStatus: RESERVATION_STATUSES.RELEASED,
            paymentStatus: PAYMENT_STATUSES.COMPLETED,
          },
        },
        withSession({ new: true }, session)
      );

      if (!updatedOrder) {
        throw new AppError('Order preference already updated or ineligible', 409, 'PREFERENCE_CONFLICT');
      }

      const convTxnId = generateId('WTX');
      const sbCredits = updatedOrder.amountInPaise / 100;

      await postDoubleEntry({
        transactionId: convTxnId,
        referenceType: LEDGER_REFERENCE_TYPES.PREFERENCE_CONVERSION,
        referenceId: updatedOrder.orderId,
        session,
        entries: [
          {
            userId: dealerId,
            accountType: LEDGER_ACCOUNT_TYPES.WALLET_PENDING,
            debit: updatedOrder.amountInPaise,
            credit: 0,
            note: `Released held order ${updatedOrder.orderId} for marketplace conversion`,
          },
          {
            userId: dealerId,
            accountType: LEDGER_ACCOUNT_TYPES.WALLET_AVAILABLE,
            debit: 0,
            credit: updatedOrder.amountInPaise,
            note: `Converted ${sbCredits} SB to dealer spendable marketplace balance`,
          },
        ],
      });

      await WalletTransaction.updateOne(
        { transactionId: txn.transactionId },
        { $set: { status: WALLET_TXN_STATUSES.COMPLETED } },
        withSession({}, session)
      );

      const conversionTxn = await WalletTransaction.create(
        [
          {
            transactionId: convTxnId,
            userId: dealerId,
            orderId: updatedOrder.orderId,
            amountInPaise: updatedOrder.amountInPaise,
            spareBucks: sbCredits,
            transactionType: WALLET_TXN_TYPES.MARKETPLACE_CONVERSION,
            direction: TXN_DIRECTIONS.CREDIT,
            status: WALLET_TXN_STATUSES.COMPLETED,
            provider: updatedOrder.provider,
            isSandbox: updatedOrder.isSandbox,
            idempotencyKey,
            description: `Converted order ${updatedOrder.orderId} into ${sbCredits} spendable SpareBucks`,
          },
        ],
        withSession({}, session)
      ).then((docs) => docs[0]);

      return {
        preference: DEALER_SETTLEMENT_PREFERENCES.MARKETPLACE,
        order: serializeOrder(updatedOrder),
        conversionTransaction: conversionTxn,
      };
    });
  }

  // Option B: Bank settlement (delegates explicitly to settlement service)
  const { requestBankSettlement } = require('./settlement.service');
  const settlementResult = await requestBankSettlement({
    dealerId,
    orderId: order.orderId,
    bankAccountId,
    idempotencyKey,
  });

  return {
    preference: DEALER_SETTLEMENT_PREFERENCES.BANK_SETTLEMENT,
    ...settlementResult,
  };
}

function assertCanApproveOrReject(order, user) {
  const isAdmin = user.role === 'admin';
  const isAssignedApprover =
    order.assignedApproverId && String(order.assignedApproverId) === String(user._id);
  const allowBuyerSelf = process.env.SPAREBUCKS_ALLOW_BUYER_SELF_APPROVAL === 'true';
  const isBuyerSelf = String(order.buyerId) === String(user._id);

  if (isBuyerSelf && !isAdmin && !allowBuyerSelf) {
    throw new AppError(
      'Buyers cannot self-approve their own purchase orders',
      403,
      'SELF_APPROVAL_FORBIDDEN'
    );
  }
  if (!isAdmin && !isAssignedApprover && !(isBuyerSelf && allowBuyerSelf)) {
    throw new AppError(
      'Only an authorised approver or backend admin can approve or reject purchase orders',
      403,
      'APPROVAL_FORBIDDEN'
    );
  }
}

async function listPurchaseApprovals({ user, query = {} }) {
  const { page, limit, skip } = parsePagination(query, 20, 100);
  const filter = {};
  if (query.status) filter.purchaseApprovalStatus = query.status;
  if (query.escalatedOnly) filter.approvalEscalated = true;

  if (user.role !== 'admin') {
    filter.$or = [
      { buyerId: user._id },
      { dealerId: user._id },
      { assignedApproverId: user._id },
    ];
  }

  const [orders, total] = await Promise.all([
    PurchaseOrder.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    PurchaseOrder.countDocuments(filter),
  ]);

  return {
    pagination: buildPaginationMeta(total, page, limit),
    data: orders.map((o) => serializeOrder(o)),
  };
}

async function approvePurchaseOrder({ orderId, user, note }) {
  const order = await PurchaseOrder.findOne({ orderId });
  if (!order) {
    throw new AppError('Purchase order not found', 404, 'ORDER_NOT_FOUND');
  }
  assertCanApproveOrReject(order, user);

  if (order.purchaseApprovalStatus !== PURCHASE_APPROVAL_STATUSES.PENDING) {
    throw new AppError(
      `Order is already '${order.purchaseApprovalStatus}'`,
      409,
      'APPROVAL_ALREADY_DECIDED'
    );
  }

  const now = new Date();
  const updated = await PurchaseOrder.findOneAndUpdate(
    { _id: order._id, purchaseApprovalStatus: PURCHASE_APPROVAL_STATUSES.PENDING },
    {
      $set: {
        purchaseApprovalStatus: PURCHASE_APPROVAL_STATUSES.APPROVED,
        approvedBy: user._id,
        approvedAt: now,
        approvalNote: note || 'Purchase approved',
        approvalEscalated: false,
      },
    },
    { new: true }
  );

  if (!updated) {
    throw new AppError('Purchase approval was already decided concurrently', 409, 'APPROVAL_CONFLICT');
  }

  const eligibility = computeSettlementEligibility(updated, now);
  updated.settlementEligibility = eligibility.state;
  await updated.save();

  await Promise.all([
    createNotification({
      userId: updated.dealerId,
      type: NOTIFICATION_TYPES.APPROVAL_UPDATE,
      title: 'Purchase Order Approved',
      message: eligibility.eligible
        ? `Order ${updated.orderId} is approved and eligible. Choose Marketplace or Bank Settlement.`
        : `Order ${updated.orderId} is approved. Funds unlock once remaining holding/gateway checks complete.`,
      link: '/supplier/transactions',
    }),
    createNotification({
      userId: updated.buyerId,
      type: NOTIFICATION_TYPES.APPROVAL_UPDATE,
      title: 'Purchase Order Approved',
      message: `Your purchase order ${updated.orderId} has been approved.`,
      link: '/factory/transactions',
    }),
  ]);

  return serializeOrder(updated, now);
}

async function rejectPurchaseOrder({ orderId, user, reason }) {
  const order = await PurchaseOrder.findOne({ orderId });
  if (!order) {
    throw new AppError('Purchase order not found', 404, 'ORDER_NOT_FOUND');
  }
  assertCanApproveOrReject(order, user);

  if (order.purchaseApprovalStatus !== PURCHASE_APPROVAL_STATUSES.PENDING) {
    throw new AppError(
      `Order is already '${order.purchaseApprovalStatus}'`,
      409,
      'APPROVAL_ALREADY_DECIDED'
    );
  }

  return withOptionalTransaction(async (session) => {
    const now = new Date();
    const updated = await PurchaseOrder.findOneAndUpdate(
      { _id: order._id, purchaseApprovalStatus: PURCHASE_APPROVAL_STATUSES.PENDING },
      {
        $set: {
          purchaseApprovalStatus: PURCHASE_APPROVAL_STATUSES.REJECTED,
          approvedBy: user._id,
          approvedAt: now,
          rejectionReason: reason,
          settlementEligibility: 'restricted_rejected',
          reservationStatus: RESERVATION_STATUSES.LOCKED,
          paymentStatus:
            [PAYMENT_STATUSES.CAPTURED, PAYMENT_STATUSES.COMPLETED].includes(order.paymentStatus)
              ? PAYMENT_STATUSES.REFUND_PENDING
              : order.paymentStatus,
        },
      },
      withSession({ new: true }, session)
    );

    if (!updated) {
      throw new AppError('Purchase approval was already decided concurrently', 409, 'APPROVAL_CONFLICT');
    }

    // Lock dealer funds from pending -> reserved so withdrawal & marketplace spending are blocked
    if ([PAYMENT_STATUSES.CAPTURED, PAYMENT_STATUSES.COMPLETED].includes(order.paymentStatus)) {
      const lockTxnId = generateId('WTX');
      await postDoubleEntry({
        transactionId: lockTxnId,
        referenceType: LEDGER_REFERENCE_TYPES.APPROVAL_LOCK,
        referenceId: updated.orderId,
        session,
        entries: [
          {
            userId: updated.dealerId,
            accountType: LEDGER_ACCOUNT_TYPES.WALLET_PENDING,
            debit: updated.amountInPaise,
            credit: 0,
            note: `Lock pending funds on rejected order ${updated.orderId}`,
          },
          {
            userId: updated.dealerId,
            accountType: LEDGER_ACCOUNT_TYPES.WALLET_RESERVED,
            debit: 0,
            credit: updated.amountInPaise,
            note: `Funds locked pending refund/reversal: ${reason}`,
          },
        ],
      });

      if (updated.dealerTransactionId) {
        await WalletTransaction.updateOne(
          { transactionId: updated.dealerTransactionId },
          { $set: { status: WALLET_TXN_STATUSES.LOCKED } },
          withSession({}, session)
        );
      }

      await enqueueJob({
        type: JOB_TYPES.REFUND_PROCESS,
        idempotencyKey: `refund:${updated.orderId}`,
        payload: { orderId: updated.orderId, reason },
        nextRunAt: now,
        session,
      });
    } else if (updated.walletPaidInPaise > 0) {
      // Uncaptured partial-pay order: release buyer reserved SB immediately
      await postDoubleEntry({
        transactionId: generateId('WTX'),
        referenceType: LEDGER_REFERENCE_TYPES.APPROVAL_LOCK,
        referenceId: updated.orderId,
        session,
        entries: [
          {
            userId: updated.buyerId,
            accountType: LEDGER_ACCOUNT_TYPES.WALLET_RESERVED,
            debit: updated.walletPaidInPaise,
            credit: 0,
            note: `Unlock reserved SB on rejected uncaptured order ${updated.orderId}`,
          },
          {
            userId: updated.buyerId,
            accountType: LEDGER_ACCOUNT_TYPES.WALLET_AVAILABLE,
            debit: 0,
            credit: updated.walletPaidInPaise,
            note: `Returned reserved SB after rejection: ${reason}`,
          },
        ],
      });
    }

    await Promise.all([
      createNotification({
        userId: updated.dealerId,
        type: NOTIFICATION_TYPES.APPROVAL_UPDATE,
        title: 'Purchase Order Rejected — Funds Locked',
        message: `Order ${updated.orderId} was rejected (${reason}). Funds are locked and refund processing has been initiated.`,
        link: '/supplier/transactions',
      }),
      createNotification({
        userId: updated.buyerId,
        type: NOTIFICATION_TYPES.APPROVAL_UPDATE,
        title: 'Purchase Order Rejected — Refund Queued',
        message: `Order ${updated.orderId} was rejected (${reason}). Refund/reversal has been initiated.`,
        link: '/factory/transactions',
      }),
    ]);

    return serializeOrder(updated, now);
  });
}

module.exports = {
  computeSettlementEligibility,
  serializeOrder,
  payMarketplaceOrder,
  confirmOrderPaymentFromWebhook,
  failOrderPaymentFromWebhook,
  getOrderByIdForUser,
  listDealerTransactions,
  getDealerTransactionDetail,
  setDealerSettlementPreference,
  listPurchaseApprovals,
  approvePurchaseOrder,
  rejectPurchaseOrder,
};
