import { chmodSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const CONFIG_DIR = join(homedir(), ".danube");
const CONFIG_FILE = join(CONFIG_DIR, "config.json");
const DEFAULT_BASE_URL = "https://api.danubeai.com";

interface ProfileConfig {
  api_key?: string;
  base_url?: string;
  [key: string]: string | undefined;
}

interface DanubeConfig {
  profiles?: Record<string, ProfileConfig>;
}

function ensureConfigDir(): void {
  const { mkdirSync } = require("node:fs");
  try {
    mkdirSync(CONFIG_DIR, { recursive: true });
  } catch {
    // already exists
  }
}

function readConfig(): DanubeConfig {
  try {
    const text = require("node:fs").readFileSync(CONFIG_FILE, "utf-8");
    return JSON.parse(text);
  } catch {
    return {};
  }
}

function writeConfig(config: DanubeConfig): void {
  ensureConfigDir();
  const { writeFileSync } = require("node:fs");
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2) + "\n", "utf-8");
  chmodSync(CONFIG_FILE, 0o600);
}

export function getProfile(profile: string = "default"): ProfileConfig {
  const config = readConfig();
  return config.profiles?.[profile] ?? {};
}

export function saveApiKey(apiKey: string, profile: string = "default"): void {
  const config = readConfig();
  if (!config.profiles) config.profiles = {};
  if (!config.profiles[profile]) config.profiles[profile] = {};
  config.profiles[profile].api_key = apiKey;
  writeConfig(config);
}

export function removeApiKey(profile: string = "default"): void {
  const config = readConfig();
  if (config.profiles?.[profile]) {
    delete config.profiles[profile].api_key;
    writeConfig(config);
  }
}

export function getApiKey(flagApiKey?: string, profile: string = "default"): string | undefined {
  if (flagApiKey) return flagApiKey;
  const envKey = process.env.DANUBE_API_KEY;
  if (envKey) return envKey;
  return getProfile(profile).api_key;
}

export function getBaseUrl(profile: string = "default"): string {
  const envUrl = process.env.DANUBE_API_URL;
  if (envUrl) return envUrl;
  return getProfile(profile).base_url ?? DEFAULT_BASE_URL;
}

export function configSet(key: string, value: string, profile: string = "default"): void {
  const config = readConfig();
  if (!config.profiles) config.profiles = {};
  if (!config.profiles[profile]) config.profiles[profile] = {};
  config.profiles[profile][key] = value;
  writeConfig(config);
}

export function configGet(key: string, profile: string = "default"): string | undefined {
  return getProfile(profile)[key];
}

export function listProfiles(): string[] {
  const config = readConfig();
  return Object.keys(config.profiles ?? {});
}
