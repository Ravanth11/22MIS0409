import { Router } from "express";
import { PriorityInboxController } from "../controllers/priorityInboxController";

export function createPriorityInboxRouter(
  controller: PriorityInboxController
): Router {
  const router = Router();

  router.get("/notifications/top", controller.getTopNotifications);

  return router;
}

