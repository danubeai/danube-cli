import type { Command } from "commander";
import { ctx } from "../index.js";
import { getPublicClient } from "../lib/api.js";
import { handleErrors } from "../lib/errors.js";
import { outputDetail, outputTable } from "../lib/output.js";
import type { Service, Tool } from "../lib/types.js";

export function register(program: Command): void {
  const services = program.command("services").description("Browse and inspect available services.");

  services
    .command("list [query]")
    .description("List or search available services")
    .option("--limit <n>", "Maximum results", "10")
    .action(
      handleErrors(async (query: string | undefined, opts: { limit: string }) => {
        const client = getPublicClient(ctx.profile);
        // Fetch all services when filtering, otherwise respect limit
        let result = await client.publicGet<Service[]>("/v1/services/public", {
          limit: query ? undefined : opts.limit,
        });

        // Client-side filtering since /v1/services/public doesn't support query param
        if (query) {
          const q = query.toLowerCase();
          result = result.filter(
            (s) => s.name.toLowerCase().includes(q) || (s.description ?? "").toLowerCase().includes(q),
          ).slice(0, parseInt(opts.limit, 10));
        }

        outputTable(
          result,
          [
            { header: "ID", key: "id", style: "dim" },
            { header: "Name", key: "name", style: "bold" },
            { header: "Type", key: "service_type" },
            { header: "Description", key: "description" },
            { header: "Tools", key: "tool_count" },
          ],
          "Services",
        );
      }),
    );

  services
    .command("info <serviceId>")
    .description("Get service details")
    .action(
      handleErrors(async (serviceId: string) => {
        const client = getPublicClient(ctx.profile);
        const service = await client.publicGet<Service>(`/v1/services/public/${serviceId}`);
        outputDetail(service, service.name);
      }),
    );

  services
    .command("tools <serviceId>")
    .description("List tools for a specific service")
    .action(
      handleErrors(async (serviceId: string) => {
        const client = getPublicClient(ctx.profile);
        const result = await client.publicGet<Tool[]>(`/v1/services/public/${serviceId}/tools`);

        outputTable(
          result,
          [
            { header: "ID", key: "id", style: "dim" },
            { header: "Name", key: "name", style: "bold" },
            { header: "Description", key: "description" },
          ],
          "Service Tools",
        );
      }),
    );
}
