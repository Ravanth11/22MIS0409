import { NextFunction, Request, Response } from "express";
import { HttpError } from "../utils/httpError";
import { Log } from "../../../logging_middleware/src/logger";
import { appConfig } from "../config/appConfig";

export function errorHandler(
  error: Error,
  _request: Request,
  response: Response,
  _next: NextFunction
): void {
  const statusCode = error instanceof HttpError ? error.statusCode : 500;
  const isProduction = appConfig.nodeEnv === "production";

  const message =
    statusCode === 500
      ? isProduction
        ? "Internal server error"
        : error.message
      : error.message;

  void Log(
    "backend",
    statusCode >= 500 ? "error" : "warn",
    "handler",
    `${message}${!isProduction && error.stack ? ` - ${error.stack}` : ""}`
  );

  response.status(statusCode).json({
    success: false,
    error: {
      message,
      statusCode,
      ...(isProduction ? {} : { stack: error.stack })
    }
  });
}

