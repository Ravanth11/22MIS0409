import express from "express";
import { PriorityInboxController } from "./controllers/priorityInboxController";
import { errorHandler } from "./middleware/errorHandler";
import { requestLogger } from "./middleware/requestLogger";
import { createPriorityInboxRouter } from "./routes/priorityInboxRoutes";
import { AffordmedAuthService } from "./services/affordmedAuthService";
import { NotificationApiService } from "./services/notificationApiService";
import { PriorityInboxService } from "./services/priorityInboxService";

const authService = new AffordmedAuthService();
const notificationApiService = new NotificationApiService(authService);
const priorityInboxService = new PriorityInboxService(notificationApiService);
const priorityInboxController = new PriorityInboxController(priorityInboxService);

export const app = express();

app.use(express.json());
app.use(requestLogger);

app.get("/health", (_request, response) => {
  response.status(200).json({ status: "ok" });
});

app.use("/api", createPriorityInboxRouter(priorityInboxController));
app.use(errorHandler);

