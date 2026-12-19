/**
 * In-app notifications (section 19).
 * GET /api/v1/notifications returns unread count + recent notifications.
 */
import { apiRequest, maybeUnwrap } from "@/lib/api";
export async function listNotifications(options) {
    const response = await apiRequest("/notifications", { signal: options?.signal });
    const unwrapped = maybeUnwrap(response);
    const items = Array.isArray(unwrapped?.data)
        ? unwrapped.data
        : Array.isArray(unwrapped?.notifications)
            ? unwrapped.notifications
            : [];
    return {
        unreadCount: typeof unwrapped?.unreadCount === "number" ? unwrapped.unreadCount : 0,
        data: items,
    };
}
export async function markNotificationRead(id, options) {
    const response = await apiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH", signal: options?.signal });
    return maybeUnwrap(response);
}
export async function markAllNotificationsRead(options) {
    const response = await apiRequest("/notifications/read-all", { method: "PATCH", signal: options?.signal });
    const unwrapped = maybeUnwrap(response);
    return {
        updated: unwrapped?.updated ?? unwrapped?.modifiedCount ?? 0,
    };
}
export const notificationService = {
    listNotifications,
    markNotificationRead,
    markAllNotificationsRead,
};
