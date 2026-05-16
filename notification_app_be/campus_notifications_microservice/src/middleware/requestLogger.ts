import { NextFunction, Request, Response } from "express";
import { Log } from "../../../logging_middleware/src/logger";

export function requestLogger(
  request: Request,
  response: Response,
  next: NextFunction
): void {
  const startedAt = Date.now();

  response.on("finish", () => {
    const durationMs = Date.now() - startedAt;
    void Log(
      "backend",
      "info",
      "middleware",
      `${request.method} ${request.originalUrl} ${response.statusCode} ${durationMs}ms`
    );
  });

  next();
}

