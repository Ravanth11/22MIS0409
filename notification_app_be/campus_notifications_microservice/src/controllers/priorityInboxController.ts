import { Request, Response, NextFunction } from "express";
import { PriorityInboxService } from "../services/priorityInboxService";
import { parseLimit } from "../utils/priorityRanker";
import { Log } from "../../../logging_middleware/src/logger";

export class PriorityInboxController {
  constructor(private readonly priorityInboxService: PriorityInboxService) {}

  getTopNotifications = async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const n = parseLimit(request.query.n);

      await Log(
        "backend",
        "info",
        "controller",
        `Fetching top ${n} notifications`
      );

      const notifications = await this.priorityInboxService.getTopUnread(n);

      response.status(200).json({
        success: true,
        count: notifications.length,
        data: notifications
      });
    } catch (error) {
      next(error);
    }
  };
}

