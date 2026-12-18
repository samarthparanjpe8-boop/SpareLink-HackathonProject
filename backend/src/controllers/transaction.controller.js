const transactionService = require('../services/transaction.service');
const { asyncHandler } = require('../utils/part2Helpers');

const listTransactions = asyncHandler(async (req, res) => {
  const result = await transactionService.listTransactions({
    role: req.user.role,
    profileId: req.profile?._id,
    query: req.query,
  });
  res.json({ success: true, pagination: result.pagination, data: result.items });
});

const getTransactionById = asyncHandler(async (req, res) => {
  const txn = await transactionService.getTransactionById({
    transactionId: req.params.id,
    role: req.user.role,
    profileId: req.profile?._id,
  });
  res.json({ success: true, data: txn });
});

module.exports = {
  listTransactions,
  getTransactionById,
};
