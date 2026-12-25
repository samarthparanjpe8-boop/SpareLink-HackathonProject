const AppError = require('../../utils/AppError');
const WebhookEvent = require('../models/WebhookEvent');
const { WEBHOOK_REPLAY_WINDOW_MS } = require('../constants');
const { hashRequestPayload } = require('../crypto');
const paymentGateway = require('./paymentGateway.service');
const { confirmTopUpFromWebhook, failTopUpFromWebhook } = require('./wallet.service');
const {
  confirmOrderPaymentFromWebhook,
  failOrderPaymentFromWebhook,
} = require('./purchaseOrder.service');
const {
  completeSettlementFromWebhook,
  failSettlementFromWebhook,
} = require('./settlement.service');

/**
 * Verifies signature (HMAC-SHA256 timingSafeEqual), checks timestamp replay window,
 * deduplicates eventId in MongoDB, and dispatches webhook events safely.
 */
async function processGatewayWebhook({ rawBody, headers, body }) {
  const signatureHeader =
    headers['x-webhook-signature'] ||
    headers['x-razorpay-signature'] ||
    '';

  if (!paymentGateway.verifyWebhookSignature({ rawBody, signatureHeader })) {
    throw new AppError('Invalid payment webhook signature', 401, 'INVALID_WEBHOOK_SIGNATURE');
  }

  // Optional replay-attack timestamp check (enforced whenever header is sent)
  const tsHeader = headers['x-webhook-timestamp'];
  if (tsHeader !== undefined) {
    const tsMs = Number(tsHeader);
    if (!Number.isFinite(tsMs) || Math.abs(Date.now() - tsMs) > WEBHOOK_REPLAY_WINDOW_MS) {
      throw new AppError(
        'Webhook timestamp is outside the allowed 5-minute replay window',
        401,
        'WEBHOOK_REPLAY_DETECTED'
      );
    }
  }

  const eventId = String(body?.eventId || body?.id || '').trim();
  const eventType = String(body?.event || body?.eventType || '').trim();
  if (!eventId || !eventType) {
    throw new AppError('Webhook payload must contain eventId and event/eventType', 400, 'INVALID_WEBHOOK_PAYLOAD');
  }

  const gatewayConfig = paymentGateway.getGatewayConfig();
  const payloadHash = hashRequestPayload(body);

  // Deduplication guard (returns 200 idempotently on duplicate deliveries)
  try {
    await WebhookEvent.create({
      eventId,
      provider: gatewayConfig.provider,
      eventType,
      payloadHash,
      status: 'received',
    });
  } catch (err) {
    if (err?.code === 11000) {
      return { duplicate: true, eventId, eventType, message: 'Webhook event already processed' };
    }
    throw err;
  }

  const data = body.data || body.payload || {};
  let outcome;

  try {
    switch (eventType) {
      case 'payment.captured': {
        if (data.purpose === 'sparebucks_top_up' || data.target === 'top_up') {
          outcome = await confirmTopUpFromWebhook({
            gatewayOrderId: data.gatewayOrderId,
            gatewayPaymentId: data.gatewayPaymentId,
            amountInPaise: data.amountInPaise,
          });
        } else {
          outcome = await confirmOrderPaymentFromWebhook({
            gatewayOrderId: data.gatewayOrderId,
            gatewayPaymentId: data.gatewayPaymentId,
            amountInPaise: data.amountInPaise,
            settlementEligible: data.settlementEligible !== false,
          });
        }
        break;
      }

      case 'payment.failed': {
        if (data.purpose === 'sparebucks_top_up' || data.target === 'top_up') {
          outcome = await failTopUpFromWebhook({
            gatewayOrderId: data.gatewayOrderId,
            reason: data.reason,
          });
        } else {
          outcome = await failOrderPaymentFromWebhook({
            gatewayOrderId: data.gatewayOrderId,
            reason: data.reason,
          });
        }
        break;
      }

      case 'settlement.processed': {
        outcome = await completeSettlementFromWebhook({
          gatewayReference: data.gatewayReference,
          completedAt: data.completedAt ? new Date(data.completedAt) : new Date(),
        });
        break;
      }

      case 'settlement.failed': {
        outcome = await failSettlementFromWebhook({
          gatewayReference: data.gatewayReference,
          reason: data.reason,
        });
        break;
      }

      default: {
        outcome = { ignored: true, reason: `Unhandled webhook eventType: ${eventType}` };
      }
    }

    await WebhookEvent.updateOne(
      { eventId },
      {
        $set: {
          status: outcome?.ignored ? 'ignored' : 'processed',
          outcome,
          processedAt: new Date(),
        },
      }
    );

    return { duplicate: false, eventId, eventType, outcome };
  } catch (err) {
    await WebhookEvent.updateOne(
      { eventId },
      { $set: { status: 'failed', outcome: { error: err.message }, processedAt: new Date() } }
    ).catch(() => {});
    throw err;
  }
}

module.exports = {
  processGatewayWebhook,
};
