import type { Command } from "commander";
import { ctx } from "../index.js";
import { getPublicClient } from "../lib/api.js";
import { handleErrors } from "../lib/errors.js";
import { outputDetail, outputTable } from "../lib/output.js";
import type { AgentSite } from "../lib/types.js";

export function register(program: Command): void {
  const sites = program.command("sites").description("Search and inspect the agent web directory.");

  sites
    .command("search <query>")
    .description("Search the agent web directory")
    .option("--category <cat>", "Filter by category")
    .option("--limit <n>", "Maximum results", "10")
    .action(
      handleErrors(async (query: string, opts: { category?: string; limit: string }) => {
        const client = getPublicClient(ctx.profile);
        const result = await client.publicGet<AgentSite[]>("/v1/agent-sites/search", {
          query,
          category: opts.category,
          limit: opts.limit,
        });

        outputTable(
          result,
          [
            { header: "ID", key: "id", style: "dim" },
            { header: "Domain", key: "domain", style: "bold" },
            { header: "Title", key: "page_title" },
            { header: "Category", key: "category" },
          ],
          `Sites matching '${query}'`,
        );
      }),
    );

  sites
    .command("get <identifier>")
    .description("Get site details by ID or domain")
    .action(
      handleErrors(async (identifier: string) => {
        const client = getPublicClient(ctx.profile);

        let site: AgentSite;
        // If it looks like a domain, try domain lookup first
        if (identifier.includes(".") && identifier.length < 100) {
          try {
            site = await client.publicGet<AgentSite>(
              `/v1/agent-sites/domain/${encodeURIComponent(identifier)}`,
            );
            outputDetail(site, site.domain);
            return;
          } catch {
            // Fall through to ID lookup
          }
        }

        site = await client.publicGet<AgentSite>(`/v1/agent-sites/${identifier}`);
        outputDetail(site, site.domain);
      }),
    );
}
