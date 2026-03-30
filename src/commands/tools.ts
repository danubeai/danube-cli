import type { Command } from "commander";
import { ctx } from "../index.js";
import { getClient, getPublicClient } from "../lib/api.js";
import { fileExists, readFile } from "../lib/compat.js";
import { handleErrors } from "../lib/errors.js";
import { output, outputDetail, outputError, outputSuccess, outputTable } from "../lib/output.js";
import { resolveTool } from "../lib/resolve.js";
import type { Rating, Tool, ToolCallResult, ToolRatingAggregates, ToolReport } from "../lib/types.js";

export function register(program: Command): void {
  const tools = program.command("tools").description("Inspect tools and run batch executions.");

  tools
    .command("info <tool>")
    .description("Print tool summary and parameter schema")
    .action(
      handleErrors(async (tool: string) => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const toolInfo = await resolveTool(client, tool);
        outputDetail(toolInfo, toolInfo.name);
      }),
    );

  tools
    .command("list [service]")
    .description("List tools, optionally filtered by service")
    .option("--limit <n>", "Maximum results", "50")
    .action(
      handleErrors(async (service: string | undefined, opts: { limit: string }) => {
        const client = getClient(ctx.apiKey, ctx.profile);

        let toolList: Tool[];
        if (service) {
          toolList = await client.get<Tool[]>("/v1/tools/search", {
            service_id: service,
            limit: opts.limit,
          });
        } else {
          toolList = await client.get<Tool[]>("/v1/tools/search", { limit: opts.limit });
        }

        outputTable(
          toolList,
          [
            { header: "ID", key: "id", style: "dim" },
            { header: "Name", key: "name", style: "bold" },
            { header: "Description", key: "description" },
          ],
        );
      }),
    );

  tools
    .command("batch <file>")
    .description("Batch execute up to 10 tools from a JSON file")
    .action(
      handleErrors(async (file: string) => {
        if (!fileExists(file)) {
          outputError("file_not_found", `File not found: ${file}`);
          process.exit(1);
        }

        let calls: unknown[];
        try {
          const parsed = JSON.parse(readFile(file));
          if (!Array.isArray(parsed)) {
            outputError("invalid_input", "Batch file must contain a JSON array");
            process.exit(1);
          }
          calls = parsed;
        } catch (e) {
          outputError("invalid_input", `Invalid JSON in ${file}: ${e instanceof Error ? e.message : String(e)}`);
          process.exit(1);
        }

        const client = getClient(ctx.apiKey, ctx.profile);
        const results = await client.post<{ results: ToolCallResult[] }>("/v1/tools/call/batch", { calls });
        output(results.results ?? results);
      }),
    );

  tools
    .command("search <query>")
    .description("Search for tools by name or description")
    .option("--service <id>", "Filter by service ID")
    .option("--limit <n>", "Maximum results", "10")
    .action(
      handleErrors(async (query: string, opts: { service?: string; limit: string }) => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const result = await client.get<Tool[]>("/v1/tools/search", {
          query,
          service_id: opts.service,
          limit: opts.limit,
        });

        outputTable(
          result,
          [
            { header: "ID", key: "id", style: "dim" },
            { header: "Name", key: "name", style: "bold" },
            { header: "Description", key: "description" },
          ],
          `Tools matching '${query}'`,
        );
      }),
    );

  tools
    .command("rate <tool> <rating>")
    .description("Rate a tool (1-5 stars)")
    .option("--comment <text>", "Optional comment")
    .action(
      handleErrors(async (tool: string, rating: string, opts: { comment?: string }) => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const toolInfo = await resolveTool(client, tool);
        const ratingNum = parseInt(rating, 10);
        if (isNaN(ratingNum) || ratingNum < 1 || ratingNum > 5) {
          outputError("invalid_input", "Rating must be between 1 and 5");
          process.exit(1);
        }

        const result = await client.post<Rating>("/v1/ratings", {
          tool_id: toolInfo.id,
          rating: ratingNum,
          comment: opts.comment,
        });
        outputSuccess(`Rated ${toolInfo.name}: ${"★".repeat(ratingNum)}${"☆".repeat(5 - ratingNum)}`);
      }),
    );

  tools
    .command("ratings <tool>")
    .description("View ratings for a tool")
    .action(
      handleErrors(async (tool: string) => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const toolInfo = await resolveTool(client, tool);
        const ratings = await client.publicGet<ToolRatingAggregates>(`/v1/ratings/tool/${toolInfo.id}`);
        outputDetail(ratings, `Ratings for ${toolInfo.name}`);
      }),
    );

  tools
    .command("report <tool>")
    .description("Report a broken or degraded tool")
    .option("--reason <reason>", "Reason: broken, degraded, incorrect_output, timeout, other", "broken")
    .option("--description <text>", "Additional details")
    .action(
      handleErrors(async (tool: string, opts: { reason: string; description?: string }) => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const toolInfo = await resolveTool(client, tool);

        const validReasons = ["broken", "degraded", "incorrect_output", "timeout", "other"];
        if (!validReasons.includes(opts.reason)) {
          outputError("invalid_input", `Invalid reason. Must be one of: ${validReasons.join(", ")}`);
          process.exit(1);
        }

        await client.post<ToolReport>(`/v1/tools/${toolInfo.id}/report`, {
          reason: opts.reason,
          description: opts.description,
        });
        outputSuccess(`Reported ${toolInfo.name} as ${opts.reason}`);
      }),
    );

  tools
    .command("recommend <tool>")
    .description("Get tool recommendations based on co-usage")
    .option("--limit <n>", "Maximum recommendations", "5")
    .action(
      handleErrors(async (tool: string, opts: { limit: string }) => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const toolInfo = await resolveTool(client, tool);
        const result = await client.get<Tool[]>("/v1/tools/recommended", {
          tool_id: toolInfo.id,
          limit: opts.limit,
        });

        outputTable(
          result,
          [
            { header: "ID", key: "tool_id", style: "dim" },
            { header: "Name", key: "tool_name", style: "bold" },
            { header: "Description", key: "description" },
            { header: "Reason", key: "reason" },
          ],
          `Recommended tools based on ${toolInfo.name}`,
        );
      }),
    );
}
