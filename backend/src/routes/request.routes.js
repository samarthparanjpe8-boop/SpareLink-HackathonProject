const express = require('express');
const controller = require('../controllers/request.controller');
const { protect, authorize } = require('../middlewares/part2AuthBridge');
const { validatePart2 } = require('../middlewares/part2Validate');
const {
  createRequestSchema,
  requestIdParamSchema,
  acceptRequestSchema,
  rejectRequestSchema,
  updateRequestStatusSchema,
  listRequestsQuerySchema,
} = require('../validators/request.validator');

const router = express.Router();

router.use(protect);

router.post('/', authorize('factory'), validatePart2(createRequestSchema), controller.createRequest);
router.get('/my', authorize('factory'), validatePart2(listRequestsQuerySchema), controller.getMyRequests);
router.get('/incoming', authorize('supplier'), validatePart2(listRequestsQuerySchema), controller.getIncomingRequests);
router.get('/:id', authorize('factory', 'supplier', 'admin'), validatePart2(requestIdParamSchema), controller.getRequestById);
router.patch('/:id/accept', authorize('supplier'), validatePart2(acceptRequestSchema), controller.acceptRequest);
router.patch('/:id/reject', authorize('supplier'), validatePart2(rejectRequestSchema), controller.rejectRequest);
router.patch('/:id/status', authorize('supplier'), validatePart2(updateRequestStatusSchema), controller.updateRequestStatus);
router.patch('/:id/cancel', authorize('factory'), validatePart2(requestIdParamSchema), controller.cancelRequest);

module.exports = router;
