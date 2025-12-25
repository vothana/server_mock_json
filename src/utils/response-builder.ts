import type { RouteConfig } from "../config/routes.js";

export type ResponseData = {
  status: number;
  data: any;
  message?: string;
};

export function buildResponse(
  routeConfig: RouteConfig,
  fileData: any,
): ResponseData {
  // If file data already has status/data structure, use it
  if (fileData && typeof fileData === "object" && "status" in fileData && "data" in fileData) {
    return {
      status: routeConfig.status || fileData.status || 200,
      data: fileData.data,
      message: fileData.message,
    };
  }

  // Otherwise, wrap the entire file data
  return {
    status: routeConfig.status || 200,
    data: fileData,
  };
}

export async function applyDelay(delayMs: number | undefined): Promise<void> {
  if (delayMs && delayMs > 0) {
    await new Promise(resolve => setTimeout(resolve, delayMs));
  }
}

