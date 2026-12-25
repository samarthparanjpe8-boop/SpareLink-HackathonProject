const crypto = require('crypto');
const AppError = require('../../utils/AppError');
const BankAccount = require('../models/BankAccount');
const Settlement = require('../models/Settlement');
const { BANK_VERIFICATION_STATUSES, SETTLEMENT_STATUSES } = require('../constants');
const {
  encryptSensitiveField,
  decryptSensitiveField,
  maskAccountNumber,
  maskIfsc,
} = require('../crypto');
const paymentGateway = require('./paymentGateway.service');

function hashAccountNumber(accountNumber) {
  return crypto.createHash('sha256').update(String(accountNumber).trim()).digest('hex');
}

async function listBankAccounts(userId) {
  return BankAccount.find({ userId, isActive: true })
    .sort({ isDefault: -1, createdAt: -1 })
    .lean({ getters: false });
}

function sanitizeAccount(doc) {
  if (!doc) return null;
  const obj = typeof doc.toJSON === 'function' ? doc.toJSON() : { ...doc };
  delete obj.encryptedAccountNumber;
  delete obj.encryptedIFSC;
  delete obj.accountNumberHash;
  delete obj.__v;
  return obj;
}

async function addBankAccount({ userId, payload }) {
  const cleanAccountNumber = payload.accountNumber.replace(/\s+/g, '');
  const cleanIfsc = payload.ifsc.trim().toUpperCase();
  const acctHash = hashAccountNumber(cleanAccountNumber);

  const duplicate = await BankAccount.findOne({ userId, accountNumberHash: acctHash, isActive: true }).lean();
  if (duplicate) {
    throw new AppError('This bank account is already added to your profile', 409, 'BANK_ACCOUNT_EXISTS');
  }

  const existingCount = await BankAccount.countDocuments({ userId, isActive: true });
  const shouldBeDefault = Boolean(payload.isDefault) || existingCount === 0;

  if (shouldBeDefault) {
    await BankAccount.updateMany({ userId, isActive: true }, { $set: { isDefault: false } });
  }

  const created = await BankAccount.create({
    userId,
    accountHolderName: payload.accountHolderName.trim(),
    encryptedAccountNumber: encryptSensitiveField(cleanAccountNumber),
    encryptedIFSC: encryptSensitiveField(cleanIfsc),
    accountNumberHash: acctHash,
    accountLast4: cleanAccountNumber.slice(-4),
    maskedAccountNumber: maskAccountNumber(cleanAccountNumber),
    maskedIFSC: maskIfsc(cleanIfsc),
    bankName: payload.bankName.trim(),
    verificationStatus: BANK_VERIFICATION_STATUSES.UNVERIFIED,
    isDefault: shouldBeDefault,
    isActive: true,
  });

  return sanitizeAccount(created);
}

async function verifyBankAccount({ userId, bankAccountId }) {
  const account = await BankAccount.findOne({ _id: bankAccountId, userId, isActive: true }).select(
    '+encryptedAccountNumber +encryptedIFSC'
  );
  if (!account) {
    throw new AppError('Bank account not found', 404, 'BANK_ACCOUNT_NOT_FOUND');
  }

  const accountNumber = decryptSensitiveField(account.encryptedAccountNumber);
  const ifsc = decryptSensitiveField(account.encryptedIFSC);

  const verification = await paymentGateway.verifyBankAccountDetails({
    accountNumber,
    ifsc,
    accountHolderName: account.accountHolderName,
  });

  account.verificationStatus = verification.status;
  account.verificationReference = verification.verificationReference;
  account.isSandboxVerification = verification.isSandbox;
  if (verification.status === BANK_VERIFICATION_STATUSES.VERIFIED) {
    account.verifiedAt = new Date();
  }
  await account.save();

  return {
    account: sanitizeAccount(account),
    verificationNotice: verification.notice,
  };
}

async function deleteBankAccount({ userId, bankAccountId }) {
  const account = await BankAccount.findOne({ _id: bankAccountId, userId, isActive: true });
  if (!account) {
    throw new AppError('Bank account not found', 404, 'BANK_ACCOUNT_NOT_FOUND');
  }

  const activeSettlement = await Settlement.findOne({
    dealerId: userId,
    bankAccountId: account._id,
    status: {
      $in: [
        SETTLEMENT_STATUSES.PENDING,
        SETTLEMENT_STATUSES.PROCESSING,
        SETTLEMENT_STATUSES.TEST_SUBMITTED,
      ],
    },
  }).lean();

  if (activeSettlement) {
    throw new AppError(
      'Cannot remove a bank account linked to an active settlement request',
      409,
      'BANK_ACCOUNT_IN_USE'
    );
  }

  account.isActive = false;
  const wasDefault = account.isDefault;
  account.isDefault = false;
  await account.save();

  if (wasDefault) {
    const nextAccount = await BankAccount.findOne({ userId, isActive: true }).sort({ createdAt: -1 });
    if (nextAccount) {
      nextAccount.isDefault = true;
      await nextAccount.save();
    }
  }

  return { deleted: true, id: String(bankAccountId) };
}

async function getVerifiedBankAccountForPayout({ userId, bankAccountId }) {
  const query = { userId, isActive: true };
  if (bankAccountId) {
    query._id = bankAccountId;
  } else {
    query.isDefault = true;
  }

  const account = await BankAccount.findOne(query);
  if (!account) {
    throw new AppError('Selected bank account not found', 404, 'BANK_ACCOUNT_NOT_FOUND');
  }
  if (account.verificationStatus !== BANK_VERIFICATION_STATUSES.VERIFIED) {
    throw new AppError(
      'Bank account must be verified before requesting a settlement',
      400,
      'BANK_ACCOUNT_NOT_VERIFIED'
    );
  }
  return sanitizeAccount(account);
}

module.exports = {
  listBankAccounts,
  addBankAccount,
  verifyBankAccount,
  deleteBankAccount,
  getVerifiedBankAccountForPayout,
  sanitizeAccount,
};
