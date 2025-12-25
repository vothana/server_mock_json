import { readdirSync, readFileSync, statSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
import type { ServerConfig } from "./server.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = join(__filename, "..", "..");

export type RouteMatch = {
  query?: Record<string, string>;
  body?: Record<string, any>;
  params?: Record<string, string>;
};

export type RouteConfig = {
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: string;
  file: string;
  status?: number;
  delay?: number;
  match?: RouteMatch;
  active?: boolean;
};

export type RouteConfigFile = {
  active?: boolean;
  routes: RouteConfig[];
};

let routeCache: RouteConfig[] | null = null;
let routeCacheTime: number = 0;
const ROUTE_CACHE_TTL = 30 * 1000; // 30 seconds

export function loadRoutes(config: ServerConfig): RouteConfig[] {
  const now = Date.now();

  // Return cached routes if still valid
  if (routeCache && (now - routeCacheTime) < ROUTE_CACHE_TTL) {
    return routeCache;
  }

  const routes: RouteConfig[] = [];
  const routesDir = join(config.configPath, "routes");

  try {
    // Check if routes directory exists
    if (!statSync(routesDir).isDirectory()) {
      console.warn(`[Routes] Routes directory not found: ${routesDir}`);
      routeCache = routes;
      routeCacheTime = now;
      return routes;
    }

    // Read all JSON files from routes directory
    const files = readdirSync(routesDir).filter(
      file => file.endsWith(".json"),
    );

    for (const file of files) {
      try {
        const filePath = join(routesDir, file);
        const content = readFileSync(filePath, "utf-8");
        const configFile = JSON.parse(content) as RouteConfigFile;

        if (Array.isArray(configFile.routes)) {
          // Apply file-level active property to routes if not explicitly set
          const fileActive = configFile.active;
          const routesWithFileActive = configFile.routes.map(route => {
            // If route doesn't have active property, inherit from file-level
            if (route.active === undefined && fileActive !== undefined) {
              return { ...route, active: fileActive };
            }
            return route;
          });
          routes.push(...routesWithFileActive);
        }
      }
      catch (error) {
        console.error(`[Routes] Error loading route file ${file}:`, error);
      }
    }

    // Sort routes by specificity (longer paths first for better matching)
    routes.sort((a, b) => b.path.length - a.path.length);

    routeCache = routes;
    routeCacheTime = now;
    console.log(`[Routes] Loaded ${routes.length} routes from ${files.length} config files`);
  }
  catch (error) {
    console.error(`[Routes] Error loading routes:`, error);
    routeCache = routes;
    routeCacheTime = now;
  }

  return routes;
}

export function clearRouteCache(): void {
  routeCache = null;
  routeCacheTime = 0;
}

export function getAllRoutePaths(routes: RouteConfig[]): string[] {
  return routes
    .filter(route => route.active !== false)
    .map(route => route.path);
}

