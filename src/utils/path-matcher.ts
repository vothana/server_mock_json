import type { RouteConfig, RouteMatch } from "../config/routes.js";

export function matchRoute(
  method: string,
  path: string,
  query: Record<string, any>,
  body: Record<string, any> | undefined,
  routes: RouteConfig[],
): RouteConfig | null {
  // Filter routes by method first
  const methodRoutes = routes.filter(
    route => route.method.toUpperCase() === method.toUpperCase(),
  );

  // Try to find exact path match first
  let matchedRoute = methodRoutes.find(route => route.path === path);

  // If no exact match, try prefix matching
  if (!matchedRoute) {
    matchedRoute = methodRoutes.find(route => path.startsWith(route.path));
  }

  if (!matchedRoute) {
    return null;
  }

  // If route has match conditions, check them
  if (matchedRoute.match) {
    const match = matchedRoute.match;

    // Check query parameters
    if (match.query) {
      for (const [key, expectedValue] of Object.entries(match.query)) {
        const actualValue = query[key];
        if (actualValue === undefined) {
          return null; // Required query param missing
        }
        if (expectedValue !== "string" && String(actualValue) !== String(expectedValue)) {
          return null; // Query param value doesn't match
        }
      }
    }

    // Check body parameters
    if (match.body && body) {
      for (const [key, expectedValue] of Object.entries(match.body)) {
        const actualValue = body[key];
        if (actualValue === undefined) {
          return null; // Required body param missing
        }
        if (expectedValue !== "any" && actualValue !== expectedValue) {
          return null; // Body param value doesn't match
        }
      }
    }
  }

  return matchedRoute;
}

export function extractPathFromUrl(url: string): string {
  try {
    const urlObj = new URL(url, "http://localhost");
    return urlObj.pathname;
  }
  catch {
    // If URL parsing fails, try to extract path manually
    const match = url.match(/^[^?]*/);
    return match ? match[0] : url;
  }
}

