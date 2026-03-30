import type { Command } from "commander";
import { ctx } from "../index.js";
import { getClient, getPublicClient } from "../lib/api.js";
import { fileExists, readFile } from "../lib/compat.js";
import { parseData } from "../lib/data-input.js";
import { handleErrors } from "../lib/errors.js";
import { output, outputDetail, outputError, outputSuccess, outputTable } from "../lib/output.js";
import type { Workflow, WorkflowExecution } from "../lib/types.js";

export function register(program: Command): void {
  const workflows = program.command("workflows").description("List, run, and manage workflows.");

  workflows
    .command("list [query]")
    .description("List public workflows")
    .option("--limit <n>", "Maximum results", "10")
    .action(
      handleErrors(async (query: string | undefined, opts: { limit: string }) => {
        const client = getPublicClient(ctx.profile);
        const result = await client.publicGet<Workflow[]>("/v1/workflows/public", {
          search: query ?? "",
          limit: opts.limit,
        });

        outputTable(
          result,
          [
            { header: "ID", key: "id", style: "dim" },
            { header: "Name", key: "name", style: "bold" },
            { header: "Description", key: "description" },
            { header: "Steps", key: "step_count" },
          ],
          "Workflows",
        );
      }),
    );

  workflows
    .command("info <workflowId>")
    .description("Get workflow details")
    .action(
      handleErrors(async (workflowId: string) => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const workflow = await client.get<Workflow>(`/v1/workflows/${workflowId}`);
        outputDetail(workflow, workflow.name);
      }),
    );

  workflows
    .command("run <workflowId>")
    .description("Execute a workflow with inputs")
    .option("-d, --data <json>", "Inputs as JSON, @file, or - for stdin")
    .action(
      handleErrors(async (workflowId: string, opts: { data?: string }) => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const inputs = await parseData(opts.data);
        const execution = await client.post<WorkflowExecution>(
          `/v1/workflows/${workflowId}/execute`,
          { inputs },
        );
        outputDetail(execution, `Workflow Execution ${execution.id}`);
      }),
    );

  workflows
    .command("status <executionId>")
    .description("Check workflow execution status")
    .action(
      handleErrors(async (executionId: string) => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const execution = await client.get<WorkflowExecution>(
          `/v1/workflows/executions/${executionId}`,
        );
        outputDetail(execution, `Execution ${execution.id}`);
      }),
    );

  workflows
    .command("create <file>")
    .description("Create a workflow from a JSON spec file")
    .action(
      handleErrors(async (file: string) => {
        if (!fileExists(file)) {
          outputError("file_not_found", `File not found: ${file}`);
          process.exit(1);
        }

        let spec: Record<string, unknown>;
        try {
          spec = JSON.parse(readFile(file));
        } catch (e) {
          outputError("invalid_input", `Invalid JSON: ${e instanceof Error ? e.message : String(e)}`);
          process.exit(1);
        }

        const client = getClient(ctx.apiKey, ctx.profile);
        const workflow = await client.post<Workflow>("/v1/workflows", {
          name: spec.name,
          steps: spec.steps ?? [],
          description: spec.description ?? "",
          visibility: spec.visibility ?? "private",
          tags: spec.tags,
        });
        outputDetail(workflow, `Created: ${workflow.name}`);
      }),
    );

  workflows
    .command("update <workflowId> <file>")
    .description("Update a workflow from a JSON spec file")
    .action(
      handleErrors(async (workflowId: string, file: string) => {
        if (!fileExists(file)) {
          outputError("file_not_found", `File not found: ${file}`);
          process.exit(1);
        }

        let spec: Record<string, unknown>;
        try {
          spec = JSON.parse(readFile(file));
        } catch (e) {
          outputError("invalid_input", `Invalid JSON: ${e instanceof Error ? e.message : String(e)}`);
          process.exit(1);
        }

        const client = getClient(ctx.apiKey, ctx.profile);
        const workflow = await client.patch<Workflow>(`/v1/workflows/${workflowId}`, spec);
        outputDetail(workflow, `Updated: ${workflow.name}`);
      }),
    );

  workflows
    .command("delete <workflowId>")
    .description("Delete a workflow you own")
    .action(
      handleErrors(async (workflowId: string) => {
        const client = getClient(ctx.apiKey, ctx.profile);
        await client.delete(`/v1/workflows/${workflowId}`);
        outputSuccess(`Deleted workflow ${workflowId}`);
      }),
    );
}
