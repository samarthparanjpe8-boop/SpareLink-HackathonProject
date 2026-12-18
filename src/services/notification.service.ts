/**
 * In-app notifications (section 19).
 * GET /api/v1/notifications returns unread count + recent notifications.
 */

import { apiRequest, maybeUnwrap } from "@/lib/api";
import type {
  ApiSuccess,
  MarkAllReadResponse,
  Notification,
  NotificationListResponse,
  RequestOptions,
} from "@/types";

export async function listNotifications(
  options?: RequestOptions,
): Promise<NotificationListResponse> {
  const response = await apiRequest<NotificationListResponse | ApiSuccess<NotificationListResponse>>(
    "/notifications",
    { signal: options?.signal },
  );
  return maybeUnwrap(response);
}

export async function markNotificationRead(
  id: string,
  options?: RequestOptions,
): Promise<Notification> {
  const response = await apiRequest<Notification | ApiSuccess<Notification>>(
    `/notifications/${encodeURIComponent(id)}/read`,
    { method: "PATCH", signal: options?.signal },
  );
  return maybeUnwrap(response);
}

export async function markAllNotificationsRead(options?: RequestOptions): Promise<MarkAllReadResponse> {
  const response = await apiRequest<MarkAllReadResponse | ApiSuccess<MarkAllReadResponse>>(
    "/notifications/read-all",
    { method: "PATCH", signal: options?.signal },
  );
  return maybeUnwrap(response);
}

export const notificationService = {
  listNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
