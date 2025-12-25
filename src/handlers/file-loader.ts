import { readFileSync, watch, existsSync, statSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
import type { ServerConfig } from "../config/server.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = join(__filename, "..", "..");

type FileCacheEntry = {
  data: any;
  timestamp: number;
  path: string;
};

const fileCache = new Map<string, FileCacheEntry>();
let watcherInitialized = false;

export function loadJSONFile(
  filePath: string,
  config: ServerConfig,
): any {
  // Resolve file path relative to data directory or absolute
  let resolvedPath: string;
  if (filePath.startsWith("/") || filePath.match(/^[A-Z]:/)) {
    // Absolute path
    resolvedPath = filePath;
  }
  else {
    // Relative to data directory (json folder)
    // path.join() handles both forward and backslashes correctly
    resolvedPath = join(config.dataPath, filePath);
  }

  const cacheKey = resolvedPath;
  const now = Date.now();

  // Check cache first
  const cached = fileCache.get(cacheKey);
  if (cached && existsSync(resolvedPath)) {
    // Check if file was modified (simple check - in production, use file stats)
    try {
      const stats = statSync(resolvedPath);
      if (stats.mtimeMs <= cached.timestamp) {
        return cached.data;
      }
    }
    catch {
      // If stat fails, reload file
    }
  }

  // Load file
  try {
    if (!existsSync(resolvedPath)) {
      // Provide more helpful error message
      const errorMsg = `File not found: ${resolvedPath}\n` +
        `  - Data path: ${config.dataPath}\n` +
        `  - Requested file: ${filePath}\n` +
        `  - Resolved path: ${resolvedPath}`;
      console.error(`[FileLoader] ${errorMsg}`);
      throw new Error(errorMsg);
    }

    const content = readFileSync(resolvedPath, "utf-8");
    const data = JSON.parse(content);

    // Cache the file
    fileCache.set(cacheKey, {
      data,
      timestamp: now,
      path: resolvedPath,
    });

    // Initialize file watcher on first load
    if (!watcherInitialized) {
      initializeFileWatcher(config);
      watcherInitialized = true;
    }

    return data;
  }
  catch (error) {
    console.error(`[FileLoader] Error loading file ${resolvedPath}:`, error);
    throw error;
  }
}

function initializeFileWatcher(config: ServerConfig): void {
  try {
    // Watch the data directory for changes
    watch(
      config.dataPath,
      { recursive: true },
      (eventType, filename) => {
        if (filename && (eventType === "change" || eventType === "rename")) {
          // Clear cache for this file
          const filePath = join(config.dataPath, filename);
          fileCache.delete(filePath);

          // Also clear by relative path
          for (const [key, entry] of fileCache.entries()) {
            if (entry.path === filePath) {
              fileCache.delete(key);
              break;
            }
          }

          console.log(`[FileLoader] File changed, cache cleared: ${filename}`);
        }
      },
    );
    console.log(`[FileLoader] File watcher initialized for ${config.dataPath}`);
  }
  catch (error) {
    console.warn(`[FileLoader] Could not initialize file watcher:`, error);
  }
}

export function clearFileCache(): void {
  fileCache.clear();
}

export function getCachedFileCount(): number {
  return fileCache.size;
}

