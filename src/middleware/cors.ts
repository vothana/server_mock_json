import type { Request, Response, NextFunction } from "express";
import type { ServerConfig } from "../config/server.js";

export function createCorsMiddleware(config: ServerConfig) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!config.cors.enabled) {
      return next();
    }

    const origin = req.headers.origin;

    // Handle wildcard origin
    if (config.cors.origin === "*") {
      res.setHeader("Access-Control-Allow-Origin", "*");
    }
    else if (Array.isArray(config.cors.origin)) {
      if (origin && config.cors.origin.includes(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
      }
    }
    else if (config.cors.origin) {
      res.setHeader("Access-Control-Allow-Origin", config.cors.origin);
    }

    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, Accept-Language");
    res.setHeader("Access-Control-Allow-Credentials", "true");

    // Handle preflight requests
    if (req.method === "OPTIONS") {
      res.status(200).end();
      return;
    }

    next();
  };
}

