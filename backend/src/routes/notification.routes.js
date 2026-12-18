const express = require('express');
const controller = require('../controllers/notification.controller');
const { protect } = require('../middlewares/part2AuthBridge');
const { validatePart2 } = require('../middlewares/part2Validate');
const { requestIdParamSchema } = require('../validators/request.validator');

const router = express.Router();

router.use(protect);

router.get('/', controller.listNotifications);
router.patch('/read-all', controller.markAllNotificationsRead);
router.patch('/:id/read', validatePart2(requestIdParamSchema), controller.markNotificationRead);

module.exports = router;
