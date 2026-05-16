import { app } from "./app";
import { appConfig } from "./config/appConfig";
import { Log } from "../../logging_middleware/src/logger";

app.listen(appConfig.port, () => {
  void Log(
    "backend",
    "info",
    "route",
    `Campus notifications service started on port ${appConfig.port}`
  );

  console.log(`Campus notifications service running on port ${appConfig.port}`);
});

