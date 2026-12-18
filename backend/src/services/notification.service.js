const Notification = require('../models/Notification');

async function createNotification({ userId, type, title, message, link }) {
  if (!userId) return null;
  return Notification.create({
    userId,
    type,
    title,
    message,
    link,
  });
}

async function getUserNotifications(userId, { limit = 25 } = {}) {
  const safeLimit = Math.min(100, Math.max(1, limit));
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ userId }).sort({ createdAt: -1 }).limit(safeLimit).lean(),
    Notification.countDocuments({ userId, isRead: false }),
  ]);

  return { notifications, unreadCount };
}

async function markAsRead(userId, notificationId) {
  const updated = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { $set: { isRead: true } },
    { new: true }
  ).lean();

  return updated;
}

async function markAllAsRead(userId) {
  const result = await Notification.updateMany(
    { userId, isRead: false },
    { $set: { isRead: true } }
  );
  return { modifiedCount: result.modifiedCount ?? 0 };
}

module.exports = {
  createNotification,
  getUserNotifications,
  markAsRead,
  markAllAsRead,
};
