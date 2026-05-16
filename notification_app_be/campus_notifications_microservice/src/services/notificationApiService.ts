import { appConfig } from "../config/appConfig";
import {
  Notification,
  NotificationsApiResponse
} from "../types/notification";
import { HttpError } from "../utils/httpError";
import { AffordmedAuthService } from "./affordmedAuthService";
import { Log } from "../../../logging_middleware/src/logger";

export class NotificationApiService {
  constructor(private readonly authService: AffordmedAuthService) {}

  async fetchNotifications(): Promise<Notification[]> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), appConfig.requestTimeoutMs);

    try {
      const token = await this.authService.getBearerToken();

      await Log(
        "backend",
        "info",
        "service",
        "Fetching notifications from protected Affordmed API"
      );

      const response = await fetch(`${appConfig.affordmedBaseUrl}/notifications`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        signal: controller.signal
      });

      if (!response.ok) {
        const errorBody = await response.text().catch(() => "No error body");
        await Log(
          "backend",
          "error",
          "service",
          `Notifications API failed: ${response.status} - ${errorBody}`
        );
        throw new HttpError(
          response.status === 401 ? 401 : 502,
          `Notifications API failed with status ${response.status}`
        );
      }

      const body = (await response.json()) as NotificationsApiResponse;

      if (!body || !Array.isArray(body.notifications)) {
        await Log(
          "backend",
          "error",
          "service",
          "Invalid response format from Notifications API"
        );
        throw new HttpError(502, "Invalid notifications API response");
      }

      await Log(
        "backend",
        "info",
        "service",
        `Successfully fetched ${body.notifications.length} notifications`
      );

      return body.notifications;
    } catch (error) {
      if (error instanceof HttpError) {
        throw error;
      }

      const message = error instanceof Error ? error.message : "Unknown error";
      await Log("backend", "error", "service", `Fetch failed: ${message}`);

      throw new HttpError(502, `Failed to fetch notifications: ${message}`);
    } finally {
      clearTimeout(timeout);
    }
  }
}

