const notificationService = require('../services/notification.service');
const { asyncHandler, Part2Error } = require('../utils/part2Helpers');

const listNotifications = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit, 10) || 25;
  const result = await notificationService.getUserNotifications(req.user._id, { limit });
  res.json({ success: true, data: result });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  const updated = await notificationService.markAsRead(req.user._id, req.params.id);
  if (!updated) {
    throw new Part2Error('Notification not found.', 404, 'NOTIFICATION_NOT_FOUND');
  }
  res.json({ success: true, data: updated });
});

const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllAsRead(req.user._id);
  res.json({ success: true, data: result });
});

module.exports = {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
