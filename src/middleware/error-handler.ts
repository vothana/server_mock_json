import type { Request, Response, NextFunction } from "express";

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  console.error("[ErrorHandler] Unhandled error:", err);

  res.status(500).json({
    status: 500,
    data: null,
    message: err.message || "Internal server error",
  });
}

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    status: 404,
    data: null,
    message: `Route not found: ${req.method} ${req.url}`,
  });
}

