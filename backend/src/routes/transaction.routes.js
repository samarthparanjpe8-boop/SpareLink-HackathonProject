const express = require('express');
const controller = require('../controllers/transaction.controller');
const { protect, authorize } = require('../middlewares/part2AuthBridge');
const { validatePart2 } = require('../middlewares/part2Validate');
const {
  listTransactionsQuerySchema,
  transactionIdParamSchema,
} = require('../validators/request.validator');

const router = express.Router();

router.use(protect);

router.get('/', authorize('factory', 'supplier', 'admin'), validatePart2(listTransactionsQuerySchema), controller.listTransactions);
router.get('/:id', authorize('factory', 'supplier', 'admin'), validatePart2(transactionIdParamSchema), controller.getTransactionById);

module.exports = router;
