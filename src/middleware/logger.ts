import type { Request, Response, NextFunction } from "express";

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const startTime = Date.now();

  // Log request
  console.log(
    `[${new Date().toISOString()}] ${req.method} ${req.url}`,
    req.query && Object.keys(req.query).length > 0 ? `Query: ${JSON.stringify(req.query)}` : "",
    req.body && Object.keys(req.body).length > 0 ? `Body: ${JSON.stringify(req.body)}` : "",
  );

  // Log response when finished
  res.on("finish", () => {
    const duration = Date.now() - startTime;
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.url} - ${res.statusCode} (${duration}ms)`,
    );
  });

  next();
}

