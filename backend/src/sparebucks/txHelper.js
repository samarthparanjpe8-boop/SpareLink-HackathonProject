const mongoose = require('mongoose');

let cachedSupportsTxns = null;

async function supportsMongoTransactions() {
  if (cachedSupportsTxns !== null && mongoose.connection.readyState === 1) {
    return cachedSupportsTxns;
  }
  try {
    if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
      return false;
    }
    const admin = mongoose.connection.db.admin();
    const hello = await admin.command({ hello: 1 });
    const supported = Boolean(hello.setName || hello.msg === 'isdbgrid');
    cachedSupportsTxns = supported;
    return supported;
  } catch (_err) {
    return false;
  }
}

function resetTransactionSupportCache() {
  cachedSupportsTxns = null;
}

/**
 * Executes fn(session) inside a real MongoDB ACID multi-document transaction
 * when running on a replica set / Atlas / mongos. On standalone MongoDB
 * (such as default mongodb-memory-server), invokes fn(null) so callers rely
 * on strict single-document atomic guards, unique indexes & idempotency records.
 */
async function withOptionalTransaction(fn) {
  const canUseTxn = await supportsMongoTransactions();
  if (!canUseTxn) {
    return fn(null);
  }

  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

function withSession(queryOrOptions, session) {
  if (!session) return queryOrOptions;
  return { ...queryOrOptions, session };
}

module.exports = {
  supportsMongoTransactions,
  resetTransactionSupportCache,
  withOptionalTransaction,
  withSession,
};
