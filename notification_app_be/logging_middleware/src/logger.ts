export type LogStack = "backend" | "frontend";
export type LogLevel = "debug" | "info" | "warn" | "error" | "fatal";
export type BackendPackage =
  | "cache"
  | "controller"
  | "cron_job"
  | "db"
  | "domain"
  | "handler"
  | "repository"
  | "route"
  | "service"
  | "auth"
  | "config"
  | "middleware"
  | "utils";

const LOGGING_URL =
  process.env.AFFORDMED_LOG_URL ??
  `${process.env.AFFORDMED_BASE_URL ?? "http://4.224.186.213/evaluation-service"}/logs`;

const ACCESS_TOKEN = process.env.AFFORDMED_ACCESS_TOKEN;

function isValidMessage(message: string): boolean {
  return typeof message === "string" && message.trim().length > 0;
}

export async function Log(
  stack: LogStack,
  level: LogLevel,
  packageName: BackendPackage,
  message: string
): Promise<void> {
  if (!isValidMessage(message)) {
    return;
  }

  const payload = {
    stack,
    level,
    package: packageName,
    message
  };

  try {
    if (!ACCESS_TOKEN) {
      console.log(JSON.stringify(payload));
      return;
    }

    const response = await fetch(LOGGING_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${ACCESS_TOKEN}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      console.warn(`Remote logging failed with status ${response.status}`);
    }
  } catch (error) {
    console.warn("Remote logging failed", error);
  }
}

