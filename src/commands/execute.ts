import type { Command } from "commander";
import { ctx } from "../index.js";
import { getClient } from "../lib/api.js";
import { parseData } from "../lib/data-input.js";
import { handleErrors } from "../lib/errors.js";
import { output } from "../lib/output.js";
import { isUUID, resolveTool } from "../lib/resolve.js";
import type { ToolCallResult } from "../lib/types.js";

export function register(program: Command): void {
  program
    .command("execute <tool>")
    .description("Run a tool. Handles validation and auth checks automatically.")
    .option("-d, --data <json>", "JSON args: '{...}', @file, or - for stdin")
    .option("--dry-run", "Validate without executing", false)
    .option("--get-schema", "Print the tool's parameter schema", false)
    .addHelpText("after", "\nExamples:\n  $ danube execute gmail-send-email -d '{\"to\":\"a@b.com\",\"subject\":\"Hi\"}'\n  $ danube execute <tool-id> -d @params.json\n  $ danube execute <tool-name> --get-schema\n  $ danube execute <tool-name> --dry-run")
    .action(
      handleErrors(async (tool: string, opts: { data?: string; dryRun: boolean; getSchema: boolean }) => {
        const client = getClient(ctx.apiKey, ctx.profile);

        // --get-schema: print parameter schema and exit
        if (opts.getSchema) {
          const toolInfo = await resolveTool(client, tool);
          output({
            id: toolInfo.id,
            name: toolInfo.name,
            description: toolInfo.description,
            parameters: toolInfo.parameters,
          });
          return;
        }

        const params = await parseData(opts.data);

        // --dry-run: validate and preview
        if (opts.dryRun) {
          const toolInfo = await resolveTool(client, tool);
          output({
            dry_run: true,
            tool_id: toolInfo.id,
            tool_name: toolInfo.name,
            parameters: params,
            cost_cents: toolInfo.price_per_call_cents,
          });
          return;
        }

        // Resolve tool ID if name was given
        let toolId = tool;
        if (!isUUID(tool)) {
          const toolInfo = await resolveTool(client, tool);
          toolId = toolInfo.id;
        }

        const result = await client.post<ToolCallResult>(`/v1/tools/call/${toolId}`, {
          tool_input: params,
        });

        const hasError = result.error || result.success === false;
        output({
          success: result.success ?? !result.error,
          result: result.result,
          error: result.error,
          tool_id: result.tool_id,
          tool_name: result.tool_name,
          duration_ms: result.duration_ms,
        });
        if (hasError) process.exit(1);
      }),
    );
}
