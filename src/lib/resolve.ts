import type { ApiClient } from "./api.js";
import { outputError } from "./output.js";
import type { Tool } from "./types.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUUID(value: string): boolean {
  return UUID_RE.test(value);
}

/**
 * Resolve a tool by UUID or name. If the input is a UUID, fetches directly.
 * Otherwise, searches by name and returns the best match.
 */
export async function resolveTool(client: ApiClient, tool: string): Promise<Tool> {
  if (isUUID(tool)) {
    return client.publicGet<Tool>(`/v1/tools/public/${tool}`);
  }
  const results = await client.get<Tool[]>("/v1/tools/search", { query: tool, limit: "1" });
  if (!results.length) {
    outputError("not_found", `No tool found matching '${tool}'`);
    process.exit(1);
  }
  return client.publicGet<Tool>(`/v1/tools/public/${results[0].id}`);
}
