import type { Request, Response, NextFunction } from "express";
import { matchRoute, extractPathFromUrl } from "../utils/path-matcher.js";
import { loadJSONFile } from "./file-loader.js";
import { buildResponse, applyDelay } from "../utils/response-builder.js";
import { findFileForRoute } from "../utils/route-discovery.js";
import type { RouteConfig } from "../config/routes.js";
import type { ServerConfig } from "../config/server.js";

/**
 * Pagination and control parameters that should be ignored when filtering
 */
const PAGINATION_PARAMS = new Set([
  "p",
  "page",
  "limit",
  "offset",
  "skip",
  "take",
  "per_page",
  "perPage",
  "size",
  "sort",
  "order",
  "orderBy",
]);

/**
 * Filter array by query parameters
 * Supports filtering by _id, id, or any other property
 * Returns a single item when filtering by id, or an array for other filters
 * Pagination parameters are ignored
 */
function filterArrayByQuery(array: any[], query: Record<string, any>): any | any[] | null {
  if (!Array.isArray(array) || Object.keys(query).length === 0) {
    return array;
  }

  // Remove pagination parameters from query before filtering
  const filterQuery = Object.fromEntries(
    Object.entries(query).filter(([key]) => !PAGINATION_PARAMS.has(key)),
  );

  // If no filter parameters remain, return the original array
  if (Object.keys(filterQuery).length === 0) {
    return array;
  }

  // Filter by id or _id (most common case) - returns single item
  if (filterQuery.id) {
    // Exact match by _id or id field
    const filtered = array.filter((item) => {
      return item._id === filterQuery.id || item.id === filterQuery.id;
    });

    // Return the first match or null if not found
    return filtered.length > 0 ? filtered[0] : null;
  }

  // Filter by other query parameters - returns array
  return array.filter((item) => {
    return Object.entries(filterQuery).every(([key, value]) => {
      return item[key] === value || item[key]?._id === value;
    });
  });
}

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

      // Filter data by query parameters if data is an array and query params exist
      // This handles cases like /exam/detail?id=exam-math-002
      if (Object.keys(query).length > 0) {
        // If fileData has status/data structure, filter the data array
        if (fileData && typeof fileData === "object" && "status" in fileData && "data" in fileData) {
          if (Array.isArray(fileData.data)) {
            const filtered = filterArrayByQuery(fileData.data, query);
            fileData = {
              ...fileData,
              data: filtered,
            };
          }
        }
        // If fileData is directly an array, filter it
        else if (Array.isArray(fileData)) {
          fileData = filterArrayByQuery(fileData, query);
        }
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

