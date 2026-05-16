import { Notification } from "../types/notification";
import { rankUnreadNotifications } from "../utils/priorityRanker";
import { NotificationApiService } from "./notificationApiService";
import { Log } from "../../../logging_middleware/src/logger";

export class PriorityInboxService {
  constructor(private readonly notificationApiService: NotificationApiService) {}

  async getTopUnread(n: number): Promise<Notification[]> {
    const notifications = await this.notificationApiService.fetchNotifications();
    const ranked = rankUnreadNotifications(notifications, n);

    await Log(
      "backend",
      "info",
      "service",
      `Ranked and sliced ${ranked.length} notifications from total ${notifications.length} (requested top ${n})`
    );

    return ranked;
  }
}

