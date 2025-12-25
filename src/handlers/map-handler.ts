import type { Request, Response } from "express";
import type { RouteConfig } from "../config/routes.js";
import type { ServerConfig } from "../config/server.js";

export function createMapHandler(
  config: ServerConfig,
  getRoutes: () => RouteConfig[],
) {
  return (req: Request, res: Response): void => {
    try {
      // Get all routes from configuration only
      const routes = getRoutes();
      // Filter out inactive routes (active === false)
      const activeRoutes = routes.filter(route => route.active !== false);

      // Build base URL from request or config
      const protocol = req.protocol || "http";
      const host = req.get("host") || `localhost:${config.port || 3001}`;
      const baseUrl = `${protocol}://${host}`;

      // Normalize paths to include /api/ prefix for consistency
      const normalizedRoutes = activeRoutes.map((route) => {
        const normalizedPath = route.path.startsWith("/api/") ? route.path : `/api${route.path}`;
        const routeData: RouteConfig & { url?: string } = {
          ...route,
          path: normalizedPath,
        };

        // Add full URL for GET methods
        if (route.method === "GET") {
          routeData.url = `${baseUrl}${normalizedPath}`;
        }

        return routeData;
      });

      // Sort routes by path length (longer paths first) then by method
      normalizedRoutes.sort((a, b) => {
        if (b.path.length !== a.path.length) {
          return b.path.length - a.path.length;
        }
        return a.method.localeCompare(b.method);
      });

      res.json({
        routes: normalizedRoutes,
        count: normalizedRoutes.length,
        configured: normalizedRoutes.length,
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
