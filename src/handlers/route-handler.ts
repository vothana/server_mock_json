import type { Request, Response, NextFunction } from "express";
import { matchRoute, extractPathFromUrl } from "../utils/path-matcher.js";
import { loadJSONFile } from "./file-loader.js";
import { buildResponse, applyDelay } from "../utils/response-builder.js";
import { findFileForRoute } from "../utils/route-discovery.js";
import type { RouteConfig } from "../config/routes.js";
import type { ServerConfig } from "../config/server.js";

export function createRouteHandler(
  config: ServerConfig,
  getRoutes: () => RouteConfig[],
) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const method = req.method;
      let path = extractPathFromUrl(req.url);

      // Strip /api/ prefix if present for route matching
      // This allows both /api/exam and /exam to work, but configs stay clean
      if (path.startsWith("/api/")) {
        path = path.replace("/api/", "/");
      }

      const query = req.query as Record<string, any>;
      const body = req.body;

      // Get routes
      const routes = getRoutes();

      // Try to match route from configuration
      let matchedRoute = matchRoute(method, path, query, body, routes);

      // If no match found, try convention-based discovery
      if (!matchedRoute) {
        const discoveredFile = findFileForRoute(method, path, config);
        if (discoveredFile) {
          matchedRoute = {
            method: method as RouteConfig["method"],
            path,
            file: discoveredFile,
            status: 200,
          };
        }
      }

      // If still no match, return 404
      if (!matchedRoute) {
        res.status(404).json({
          status: 404,
          data: null,
          message: `Route not found: ${method} ${path}`,
        });
        return;
      }

      // Load JSON file
      let fileData;
      try {
        fileData = loadJSONFile(matchedRoute.file, config);
      }
      catch (error) {
        console.error(`[RouteHandler] Error loading file for ${path}:`, error);
        res.status(500).json({
          status: 500,
          data: null,
          message: `Failed to load response file: ${matchedRoute.file}`,
        });
        return;
      }

      // Build response
      const response = buildResponse(matchedRoute, fileData);

      // Apply delay if configured
      await applyDelay(matchedRoute.delay);

      // Send response
      res.status(response.status).json(response);
    }
    catch (error) {
      console.error("[RouteHandler] Error handling request:", error);
      next(error);
    }
  };
}

