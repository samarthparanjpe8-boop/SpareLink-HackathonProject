const AppError = require('../../utils/AppError');
const { createNotification } = require('../../services/notification.service');
const { NOTIFICATION_TYPES } = require('../../constants/statuses');
const PurchaseOrder = require('../models/PurchaseOrder');
const WalletTransaction = require('../models/WalletTransaction');
const {
  PURCHASE_APPROVAL_STATUSES,
  PAYMENT_STATUSES,
  RESERVATION_STATUSES,
  WALLET_TXN_TYPES,
  TXN_DIRECTIONS,
  WALLET_TXN_STATUSES,
  LEDGER_ACCOUNT_TYPES,
  LEDGER_REFERENCE_TYPES,
} = require('../constants');
const { paiseToSpareBucksFloor } = require('../money');
const { generateId } = require('../crypto');
const { withOptionalTransaction, withSession } = require('../txHelper');
const { postDoubleEntry } = require('./ledger.service');
const paymentGateway = require('./paymentGateway.service');

/**
 * Processes an idempotent refund/reversal for a rejected purchase order.
 * - Debits dealer's locked wallet_reserved balance
 * - Credits buyer's wallet_available for the SpareBucks portion
 * - Invokes paymentGateway.initiateRefund for any gateway cash portion
 *   and posts to refund_clearing
 */
async function processRefundForOrder({ orderId, reason }) {
  const order = await PurchaseOrder.findOne({ orderId });
  if (!order) {
    throw new AppError(`Order ${orderId} not found for refund`, 404, 'ORDER_NOT_FOUND');
  }
  if (order.paymentStatus === PAYMENT_STATUSES.REFUNDED || order.reservationStatus === RESERVATION_STATUSES.REFUNDED) {
    return { duplicate: true, order };
  }
  if (order.purchaseApprovalStatus !== PURCHASE_APPROVAL_STATUSES.REJECTED) {
    throw new AppError(
      'Refund job only processes rejected orders',
      409,
      'REFUND_NOT_PERMITTED'
    );
  }

  let gatewayRefund = null;
  if (order.gatewayAmountInPaise > 0) {
    gatewayRefund = await paymentGateway.initiateRefund({
      gatewayPaymentId: order.gatewayPaymentId,
      amountInPaise: order.gatewayAmountInPaise,
      orderId: order.orderId,
      reason: reason || order.rejectionReason,
    });
  }

  return withOptionalTransaction(async (session) => {
    const updatedOrder = await PurchaseOrder.findOneAndUpdate(
      {
        _id: order._id,
        paymentStatus: { $ne: PAYMENT_STATUSES.REFUNDED },
      },
      {
        $set: {
          paymentStatus: PAYMENT_STATUSES.REFUNDED,
          reservationStatus: RESERVATION_STATUSES.REFUNDED,
          settlementEligibility: 'refunded',
          ...(gatewayRefund?.gatewayRefundId ? { gatewayRefundId: gatewayRefund.gatewayRefundId } : {}),
        },
      },
      withSession({ new: true }, session)
    );
    if (!updatedOrder) {
      return { duplicate: true, order };
    }

    const refundTxnId = generateId('WTX');
    const entries = [
      {
        userId: updatedOrder.dealerId,
        accountType: LEDGER_ACCOUNT_TYPES.WALLET_RESERVED,
        debit: updatedOrder.amountInPaise,
        credit: 0,
        note: `Reversed locked dealer funds for rejected order ${updatedOrder.orderId}`,
      },
    ];

    if (updatedOrder.walletPaidInPaise > 0) {
      entries.push({
        userId: updatedOrder.buyerId,
        accountType: LEDGER_ACCOUNT_TYPES.WALLET_AVAILABLE,
        debit: 0,
        credit: updatedOrder.walletPaidInPaise,
        note: `Refunded ${updatedOrder.spareBucksAmount} SB to buyer for order ${updatedOrder.orderId}`,
      });
    }
    if (updatedOrder.gatewayAmountInPaise > 0) {
      entries.push({
        userId: updatedOrder.buyerId,
        accountType: LEDGER_ACCOUNT_TYPES.REFUND_CLEARING,
        debit: 0,
        credit: updatedOrder.gatewayAmountInPaise,
        note: `Gateway refund initiated (${gatewayRefund?.gatewayRefundId || 'sandbox'})`,
      });
    }

    await postDoubleEntry({
      transactionId: refundTxnId,
      referenceType: LEDGER_REFERENCE_TYPES.REFUND,
      referenceId: updatedOrder.orderId,
      session,
      entries,
    });

    await WalletTransaction.create(
      [
        {
          transactionId: refundTxnId,
          userId: updatedOrder.buyerId,
          counterpartyUserId: updatedOrder.dealerId,
          orderId: updatedOrder.orderId,
          amountInPaise: updatedOrder.amountInPaise,
          spareBucks: paiseToSpareBucksFloor(updatedOrder.walletPaidInPaise),
          transactionType: WALLET_TXN_TYPES.REFUND,
          direction: TXN_DIRECTIONS.CREDIT,
          status: WALLET_TXN_STATUSES.REFUNDED,
          provider: updatedOrder.provider,
          isSandbox: updatedOrder.isSandbox,
          gatewayReference: gatewayRefund?.gatewayRefundId || updatedOrder.orderId,
          description: `Refund processed for rejected order ${updatedOrder.orderId}`,
          metadata: {
            walletRefundedInPaise: updatedOrder.walletPaidInPaise,
            gatewayRefundedInPaise: updatedOrder.gatewayAmountInPaise,
            gatewayRefundNotice: gatewayRefund?.notice,
          },
        },
      ],
      withSession({}, session)
    );

    if (updatedOrder.dealerTransactionId) {
      await WalletTransaction.updateOne(
        { transactionId: updatedOrder.dealerTransactionId },
        { $set: { status: WALLET_TXN_STATUSES.REVERSED } },
        withSession({}, session)
      );
    }

    await Promise.all([
      createNotification({
        userId: updatedOrder.buyerId,
        type: NOTIFICATION_TYPES.WALLET_REFUND,
        title: 'Refund Completed',
        message: `Refund for rejected order ${updatedOrder.orderId} has been recorded.`,
        link: '/factory/transactions',
      }),
      createNotification({
        userId: updatedOrder.dealerId,
        type: NOTIFICATION_TYPES.WALLET_REFUND,
        title: 'Order Funds Reversed',
        message: `Locked funds for rejected order ${updatedOrder.orderId} were reversed.`,
        link: '/supplier/transactions',
      }),
    ]);

    return { duplicate: false, order: updatedOrder, gatewayRefund };
  });
}

module.exports = {
  processRefundForOrder,
};
