import chalk from "chalk";
import type { Column } from "./types.js";

// Global state — set by index.ts preAction hook
export let humanMode = false;
export let quietMode = false;

export function setHumanMode(enabled: boolean): void {
  humanMode = enabled;
}

export function setQuietMode(enabled: boolean): void {
  quietMode = enabled;
}

export function output(data: unknown): void {
  if (quietMode) return;
  console.log(JSON.stringify(data, null, 2));
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function outputTable(items: any[], columns: Column[], title?: string): void {
  if (!humanMode) {
    // In JSON mode, only emit the column keys to keep output lean
    const slim = items.map((item: Record<string, unknown>) => {
      const row: Record<string, unknown> = {};
      for (const col of columns) {
        row[col.key] = item[col.key];
      }
      return row;
    });
    output(slim);
    return;
  }

  if (title) {
    console.log(`\n${chalk.bold(title)}`);
  }

  if (items.length === 0) {
    console.log(chalk.dim("  No results found."));
    return;
  }

  // Calculate column widths
  const rows = items as Record<string, unknown>[];
  const widths: number[] = columns.map((col) => {
    const headerLen = col.header.length;
    const maxDataLen = rows.reduce((max, item) => {
      const val = String(item[col.key] ?? "");
      return Math.max(max, val.length);
    }, 0);
    return Math.min(Math.max(headerLen, maxDataLen), 60);
  });

  // Header
  const header = columns.map((col, i) => chalk.cyan.bold(col.header.padEnd(widths[i]))).join("  ");
  console.log(`  ${header}`);
  console.log(`  ${widths.map((w) => "─".repeat(w)).join("  ")}`);

  // Rows
  for (const item of rows) {
    const row = columns.map((col, i) => {
      let val = String(item[col.key] ?? "");
      if (val.length > widths[i]) {
        val = val.slice(0, widths[i] - 1) + "…";
      }
      val = val.padEnd(widths[i]);
      if (col.style === "dim") return chalk.dim(val);
      if (col.style === "bold") return chalk.bold(val);
      return val;
    }).join("  ");
    console.log(`  ${row}`);
  }
  console.log();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function outputDetail(data: any, title?: string): void {
  if (!humanMode) {
    output(data);
    return;
  }

  if (title) {
    console.log(`\n${chalk.bold(title)}`);
  }
  const record = data as Record<string, unknown>;
  for (const [key, value] of Object.entries(record)) {
    if (value === undefined || value === null) continue;
    if (typeof value === "object") {
      console.log(`  ${chalk.cyan(key + ":")}`)
      console.log(`    ${JSON.stringify(value, null, 2).split("\n").join("\n    ")}`);
    } else {
      console.log(`  ${chalk.cyan(key + ":")} ${value}`);
    }
  }
  console.log();
}

export function outputError(error: string, message: string, extra?: Record<string, unknown>): void {
  if (humanMode) {
    console.error(`${chalk.red("✗")} ${message}`);
    if (extra) {
      for (const [key, value] of Object.entries(extra)) {
        if (value !== undefined && value !== null) {
          console.error(`  ${chalk.dim(key + ":")} ${value}`);
        }
      }
    }
  } else {
    const err: Record<string, unknown> = { error, message };
    if (extra) Object.assign(err, extra);
    console.error(JSON.stringify(err));
  }
}

export function outputSuccess(message: string, data?: Record<string, unknown>): void {
  if (humanMode) {
    console.log(`${chalk.green("✓")} ${message}`);
    if (data) {
      for (const [key, value] of Object.entries(data)) {
        console.log(`  ${chalk.cyan(key + ":")} ${value}`);
      }
    }
  } else {
    const result: Record<string, unknown> = { success: true, message };
    if (data) Object.assign(result, data);
    output(result);
  }
}
