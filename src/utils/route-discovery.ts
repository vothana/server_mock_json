import { readdirSync, statSync, existsSync } from "fs";
import { join, extname, basename } from "path";
import type { ServerConfig } from "../config/server.js";

/**
 * Auto-discover JSON files in the data directory and map them to potential routes
 * This is used as a fallback when no explicit route configuration exists
 */
export function discoverRoutesFromFiles(config: ServerConfig): string[] {
  const discoveredRoutes: string[] = [];

  function scanDirectory(dirPath: string, basePath: string = ""): void {
    try {
      if (!existsSync(dirPath) || !statSync(dirPath).isDirectory()) {
        return;
      }

      const entries = readdirSync(dirPath);

      for (const entry of entries) {
        const fullPath = join(dirPath, entry);
        const stats = statSync(fullPath);

        if (stats.isDirectory()) {
          // Recursively scan subdirectories
          const newBasePath = basePath ? `${basePath}/${entry}` : `/${entry}`;
          scanDirectory(fullPath, newBasePath);
        }
        else if (extname(entry) === ".json") {
          // Found a JSON file - create potential route
          const fileName = basename(entry, ".json");

          // Skip files that look like responses (e.g., *_response.json)
          if (fileName.includes("_response") || fileName.includes("_mock")) {
            continue;
          }

          // Create route path
          let routePath = basePath;
          if (fileName !== "index") {
            routePath = basePath ? `${basePath}/${fileName}` : `/${fileName}`;
          }

          // Normalize path (remove double slashes, etc.)
          routePath = routePath.replace(/\/+/g, "/");

          if (routePath && !discoveredRoutes.includes(routePath)) {
            discoveredRoutes.push(routePath);
          }
        }
      }
    }
    catch (error) {
      console.warn(`[RouteDiscovery] Error scanning directory ${dirPath}:`, error);
    }
  }

  scanDirectory(config.dataPath);

  return discoveredRoutes.sort();
}

/**
 * Try to find a JSON file for a given route path using convention-based naming
 */
export function findFileForRoute(
  method: string,
  path: string,
  config: ServerConfig,
): string | null {
  // Remove leading slash
  const cleanPath = path.replace(/^\//, "");

  // Try different file naming conventions
  const candidates = [
    // Direct match: /qcm -> qcm.json
    join(config.dataPath, `${cleanPath}.json`),
    // With _response suffix: /qcm -> qcm_response.json
    join(config.dataPath, `${cleanPath}_response.json`),
    // With method suffix: POST /qcm/stop -> qcm/stop_post.json
    join(config.dataPath, `${cleanPath}_${method.toLowerCase()}.json`),
    // Nested: /exam/detail -> exam/detail.json
    join(config.dataPath, `${cleanPath.replace(/\//g, "/")}.json`),
    // Nested with _response: /exam/detail -> exam/detail_response.json
    join(config.dataPath, `${cleanPath.replace(/\//g, "/")}_response.json`),
  ];

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      // Return relative path from data directory
      return candidate.replace(config.dataPath + "/", "");
    }
  }

  return null;
}

