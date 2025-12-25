import type { Request, Response } from "express";
import { getAllRoutePaths } from "../config/routes.js";
import type { RouteConfig } from "../config/routes.js";
import type { ServerConfig } from "../config/server.js";

export function createMapHandler(
  _config: ServerConfig,
  getRoutes: () => RouteConfig[],
) {
  return (_req: Request, res: Response): void => {
    try {
      // Get all routes from configuration only
      const routes = getRoutes();
      const configuredPaths = getAllRoutePaths(routes);

      // Add /api/ prefix to all endpoints for consistency
      const endpoints = Array.from(new Set(configuredPaths))
        .map(path => path.startsWith("/api/") ? path : `/api${path}`)
        .sort();

      res.json({
        endpoints,
        count: endpoints.length,
        configured: endpoints.length,
      });
    }
    catch (error) {
      console.error("[MapHandler] Error generating endpoint map:", error);
      res.status(500).json({
        error: "Failed to generate endpoint map",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };
}

