const mongoose = require('mongoose');
const { LEDGER_ACCOUNT_TYPES, LEDGER_REFERENCE_TYPES } = require('../constants');

const walletLedgerSchema = new mongoose.Schema(
  {
    entryId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    transactionId: {
      type: String,
      required: true,
      trim: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    accountType: {
      type: String,
      enum: Object.values(LEDGER_ACCOUNT_TYPES),
      required: true,
    },
    debit: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: 'debit must be a safe integer in paise',
      },
    },
    credit: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: 'credit must be a safe integer in paise',
      },
    },
    referenceType: {
      type: String,
      enum: Object.values(LEDGER_REFERENCE_TYPES),
      required: true,
    },
    referenceId: {
      type: String,
      required: true,
      trim: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  {
    versionKey: false,
  }
);

walletLedgerSchema.pre('validate', function enforceOneSidedEntry(next) {
  const hasDebit = this.debit > 0;
  const hasCredit = this.credit > 0;
  if (hasDebit === hasCredit) {
    return next(
      new Error('Immutable ledger entry must have exactly one positive side (either debit or credit)')
    );
  }
  return next();
});

function blockMutation() {
  throw new Error('WalletLedger entries are immutable and cannot be modified or deleted');
}

walletLedgerSchema.pre('updateOne', blockMutation);
walletLedgerSchema.pre('updateMany', blockMutation);
walletLedgerSchema.pre('findOneAndUpdate', blockMutation);
walletLedgerSchema.pre('replaceOne', blockMutation);
walletLedgerSchema.pre('deleteOne', blockMutation);
walletLedgerSchema.pre('deleteMany', blockMutation);
walletLedgerSchema.pre('findOneAndDelete', blockMutation);

walletLedgerSchema.index({ userId: 1, accountType: 1, createdAt: 1 });
walletLedgerSchema.index({ transactionId: 1 });
walletLedgerSchema.index({ referenceType: 1, referenceId: 1 });

module.exports =
  mongoose.models.WalletLedger || mongoose.model('WalletLedger', walletLedgerSchema);
