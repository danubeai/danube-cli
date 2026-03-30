/**
 * Node-compatible replacements for Bun-specific APIs.
 */
import { execFile } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function openUrl(url: string): void {
  try {
    if (process.platform === "darwin") {
      execFile("open", [url]);
    } else if (process.platform === "linux") {
      execFile("xdg-open", [url]);
    } else {
      execFile("cmd", ["/c", "start", url]);
    }
  } catch {
    // best-effort
  }
}

export function fileExists(filepath: string): boolean {
  return existsSync(filepath);
}

export function readFile(filepath: string): string {
  return readFileSync(filepath, "utf-8");
}

export async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf-8");
}
