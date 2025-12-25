import express, { json, urlencoded } from "express";
import { loadServerConfig } from "./config/server.js";
import { loadRoutes, clearRouteCache } from "./config/routes.js";
import { createCorsMiddleware } from "./middleware/cors.js";
import { requestLogger } from "./middleware/logger.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { handleHealth } from "./handlers/health-handler.js";
import { createMapHandler } from "./handlers/map-handler.js";
import { createRouteHandler } from "./handlers/route-handler.js";
import { watch } from "chokidar";

const app = express();
const config = loadServerConfig();

// Get routes function that always returns fresh routes
function getRoutes() {
  return loadRoutes(config);
}

// Middleware
app.use(json());
app.use(urlencoded({ extended: true }));
app.use(createCorsMiddleware(config));
app.use(requestLogger);

// Special endpoints
app.get("/health", handleHealth);
app.get("/api/map", createMapHandler(config, getRoutes));

// Dynamic route handler (catch-all)
app.all("*", createRouteHandler(config, getRoutes));

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// Watch for route config changes
const routesConfigPath = `${config.configPath}/routes`;
try {
  const watcher = watch(`${routesConfigPath}/**/*.json`, {
    ignored: /node_modules/,
    persistent: true,
  });

  watcher.on("change", (path) => {
    console.log(`[Server] Route config changed: ${path}`);
    clearRouteCache();
  });

  watcher.on("add", (path) => {
    console.log(`[Server] New route config added: ${path}`);
    clearRouteCache();
  });

  watcher.on("unlink", (path) => {
    console.log(`[Server] Route config removed: ${path}`);
    clearRouteCache();
  });

  console.log(`[Server] Watching route configs in: ${routesConfigPath}`);
}
catch (error) {
  console.warn(`[Server] Could not watch route configs:`, error);
}

// Start server
const PORT = config.port || 3001;
app.listen(PORT, () => {
  console.log(`[Server] Mock API server running on http://localhost:${PORT}`);
  console.log(`[Server] Health check: http://localhost:${PORT}/health`);
  console.log(`[Server] Endpoint map: http://localhost:${PORT}/api/map`);
  console.log(`[Server] Data path: ${config.dataPath}`);
  console.log(`[Server] Config path: ${config.configPath}`);
});

