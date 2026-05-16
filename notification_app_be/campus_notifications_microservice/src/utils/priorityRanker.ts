import { Notification, NotificationType } from "../types/notification";

const TYPE_PRIORITY: Record<NotificationType, number> = {
  Placement: 3,
  Result: 2,
  Event: 1
};

export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 50;

export function parseLimit(value: unknown): number {
  if (value === undefined || value === null || value === "") {
    return DEFAULT_LIMIT;
  }

  const parsed = Number(value);

  if (
    !Number.isInteger(parsed) ||
    parsed <= 0 ||
    parsed > MAX_LIMIT
  ) {
    return DEFAULT_LIMIT;
  }

  return parsed;
}

function timestampToEpoch(timestamp: string): number {
  const normalized = timestamp.includes("T")
    ? timestamp
    : timestamp.replace(" ", "T");
  const value = Date.parse(normalized);

  return Number.isNaN(value) ? 0 : value;
}

function isUnread(notification: Notification): boolean {
  return notification.isRead !== true;
}

export function rankUnreadNotifications(
  notifications: Notification[],
  limit: number
): Notification[] {
  return notifications
    .filter(isUnread)
    .sort((left, right) => {
      const priorityDifference =
        TYPE_PRIORITY[right.Type] - TYPE_PRIORITY[left.Type];

      if (priorityDifference !== 0) {
        return priorityDifference;
      }

      const recencyDifference =
        timestampToEpoch(right.Timestamp) - timestampToEpoch(left.Timestamp);

      if (recencyDifference !== 0) {
        return recencyDifference;
      }

      return left.ID.localeCompare(right.ID);
    })
    .slice(0, limit);
}

