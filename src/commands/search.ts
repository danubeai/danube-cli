import type { Command } from "commander";
import { ctx } from "../index.js";
import { getClient } from "../lib/api.js";
import { handleErrors } from "../lib/errors.js";
import { outputTable } from "../lib/output.js";
import type { Tool } from "../lib/types.js";

export function register(program: Command): void {
  program
    .command("search <query>")
    .description("Find tools via semantic search. Use this first.")
    .option("--service <id>", "Filter by service slug or ID")
    .option("--limit <n>", "Maximum results", "10")
    .addHelpText("after", '\nExamples:\n  $ danube search "send email"\n  $ danube search "weather" --limit 5')
    .action(
      handleErrors(async (query: string, opts: { service?: string; limit: string }) => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const tools = await client.get<Tool[]>("/v1/tools/search", {
          query,
          service_id: opts.service,
          limit: opts.limit,
        });

        outputTable(
          tools,
          [
            { header: "ID", key: "id", style: "dim" },
            { header: "Name", key: "name", style: "bold" },
            { header: "Description", key: "description" },
          ],
          `Tools matching '${query}'`,
        );
      }),
    );
}
