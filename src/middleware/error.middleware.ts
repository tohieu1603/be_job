import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "@/utils/errors";
import { logger } from "@/utils/logger";
import { isProd } from "@/config/env";

// Global error handler — called last in the middleware chain. Maps known
// error types to HTTP responses and logs the rest at `error` level.
export function errorMiddleware(
  err: unknown,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      code: "VALIDATION_ERROR",
      message: "Invalid input",
      details: err.flatten(),
    });
    return;
  }

  if (err instanceof AppError) {
    if (err.status >= 500) {
      logger.error({ err, path: req.path, method: req.method }, err.message);
    } else {
      logger.warn({ code: err.code, path: req.path, method: req.method }, err.message);
    }
    res.status(err.status).json({
      success: false,
      code: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  // Postgres duplicate key → 409
  const pgErr = err as { code?: string; detail?: string; message?: string };
  if (pgErr?.code === "23505") {
    res.status(409).json({
      success: false,
      code: "CONFLICT",
      message: "Duplicate entry",
      ...(isProd ? {} : { details: pgErr.detail }),
    });
    return;
  }

  logger.error({ err, path: req.path, method: req.method }, "Unhandled error");
  res.status(500).json({
    success: false,
    code: "INTERNAL_ERROR",
    message: isProd ? "Internal server error" : (err as Error)?.message ?? "Unknown",
  });
}

export function notFoundMiddleware(req: Request, res: Response): void {
  res.status(404).json({ success: false, code: "NOT_FOUND", message: `Route ${req.method} ${req.path} not found` });
}
