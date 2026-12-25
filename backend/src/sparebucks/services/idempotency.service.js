const AppError = require('../../utils/AppError');
const IdempotencyKey = require('../models/IdempotencyKey');
const { hashRequestPayload } = require('../crypto');

/**
 * Checks or claims an idempotency key for (userId, endpoint, key).
 * Prevents duplicate financial requests and payload reuse attacks.
 */
async function executeIdempotent({ userId, endpoint, key, payload, handler }) {
  if (!key) {
    return handler();
  }

  const trimmedKey = String(key).trim();
  if (trimmedKey.length < 8 || trimmedKey.length > 128) {
    throw new AppError(
      'Idempotency-Key must be between 8 and 128 characters',
      400,
      'INVALID_IDEMPOTENCY_KEY'
    );
  }

  const requestHash = hashRequestPayload(payload);

  const existing = await IdempotencyKey.findOne({ userId, endpoint, key: trimmedKey }).lean();
  if (existing) {
    if (existing.requestHash !== requestHash) {
      throw new AppError(
        'Idempotency key was already used with a different request payload',
        409,
        'IDEMPOTENCY_PAYLOAD_MISMATCH'
      );
    }
    if (existing.status === 'completed') {
      return {
        statusCode: existing.responseStatusCode || 200,
        body: existing.responseBody,
        replayed: true,
      };
    }
    throw new AppError(
      'A request with this idempotency key is currently being processed',
      409,
      'IDEMPOTENCY_IN_PROGRESS'
    );
  }

  try {
    await IdempotencyKey.create({
      userId,
      endpoint,
      key: trimmedKey,
      requestHash,
      status: 'in_progress',
    });
  } catch (err) {
    if (err?.code === 11000) {
      const winner = await IdempotencyKey.findOne({ userId, endpoint, key: trimmedKey }).lean();
      if (winner && winner.requestHash === requestHash && winner.status === 'completed') {
        return {
          statusCode: winner.responseStatusCode || 200,
          body: winner.responseBody,
          replayed: true,
        };
      }
      throw new AppError(
        'Duplicate concurrent request detected for this idempotency key',
        409,
        'IDEMPOTENCY_CONFLICT'
      );
    }
    throw err;
  }

  try {
    const result = await handler();
    await IdempotencyKey.updateOne(
      { userId, endpoint, key: trimmedKey },
      {
        $set: {
          status: 'completed',
          responseStatusCode: result.statusCode || 200,
          responseBody: result.body,
        },
      }
    );
    return { ...result, replayed: false };
  } catch (err) {
    // Allow safe retry if operation failed before completing
    await IdempotencyKey.deleteOne({ userId, endpoint, key: trimmedKey, status: 'in_progress' }).catch(
      () => {}
    );
    throw err;
  }
}

module.exports = {
  executeIdempotent,
};
