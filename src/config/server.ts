import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
// __filename is: z_sandbox/server/src/config/server.ts
// __dirname should be: z_sandbox/server/src/config
const __dirname = dirname(__filename);

export type ServerConfig = {
  port: number;
  cors: {
    enabled: boolean;
    origin: string | string[];
  };
  dataPath: string;
  configPath: string;
};

const defaultConfig: ServerConfig = {
  port: 3001,
  cors: {
    enabled: true,
    origin: "*",
  },
  // __dirname is: z_sandbox/server/src/config
  // dataPath should be: z_sandbox/server/json (go up 2 levels from config to server, then into json)
  dataPath: join(__dirname, "..", "..", "json"),
  // configPath should be: z_sandbox/server/config (go up 1 level from config to src, then into config)
  configPath: join(__dirname, "..", "..", "config"),
};

export function loadServerConfig(): ServerConfig {
  try {
    const configPath = join(__dirname, "..", "config", "server.json");
    const configFile = readFileSync(configPath, "utf-8");
    const customConfig = JSON.parse(configFile) as Partial<ServerConfig>;
    return { ...defaultConfig, ...customConfig };
  }
  catch {
    return defaultConfig;
  }
}

