import { fileExists, readFile, readStdin } from "./compat.js";
import { outputError } from "./output.js";

/**
 * Parse the -d/--data flag value into a dict.
 *
 * Supports:
 *   - JSON string: '{"key": "value"}'
 *   - File reference: @params.json
 *   - Stdin: -
 *   - undefined: returns empty dict
 */
export async function parseData(data?: string): Promise<Record<string, unknown>> {
  if (!data) return {};

  data = data.trim();

  if (data === "-") {
    const raw = await readStdin();
    if (!raw.trim()) return {};
    try {
      return JSON.parse(raw);
    } catch (e) {
      outputError("invalid_input", `Invalid JSON from stdin: ${e instanceof Error ? e.message : String(e)}`);
      process.exit(1);
    }
  }

  if (data.startsWith("@")) {
    const filepath = data.slice(1);
    if (!fileExists(filepath)) {
      outputError("file_not_found", `File not found: ${filepath}`);
      process.exit(1);
    }
    try {
      return JSON.parse(readFile(filepath));
    } catch (e) {
      outputError("invalid_input", `Invalid JSON in ${filepath}: ${e instanceof Error ? e.message : String(e)}`);
      process.exit(1);
    }
  }

  try {
    return JSON.parse(data);
  } catch (e) {
    outputError("invalid_input", `Invalid JSON: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  }
}
