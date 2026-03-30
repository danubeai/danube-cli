import type { Command } from "commander";
import chalk from "chalk";
import { ctx } from "../index.js";
import { getClient, getPublicClient } from "../lib/api.js";
import { fileExists, readFile } from "../lib/compat.js";
import { handleErrors } from "../lib/errors.js";
import { humanMode, output, outputDetail, outputError, outputSuccess, outputTable } from "../lib/output.js";
import type { Skill } from "../lib/types.js";

export function register(program: Command): void {
  const skills = program.command("skills").description("Search, view, and manage skills.");

  skills
    .command("search <query>")
    .description("Find skills by query")
    .option("--limit <n>", "Maximum results", "10")
    .action(
      handleErrors(async (query: string, opts: { limit: string }) => {
        const client = getPublicClient(ctx.profile);
        const result = await client.publicGet<Skill[]>("/v1/skills/search", {
          query,
          limit: opts.limit,
        });

        outputTable(
          result,
          [
            { header: "ID", key: "id", style: "dim" },
            { header: "Name", key: "name", style: "bold" },
            { header: "Description", key: "description" },
          ],
          `Skills matching '${query}'`,
        );
      }),
    );

  skills
    .command("get <identifier>")
    .description("Get skill content (prints SKILL.md)")
    .action(
      handleErrors(async (identifier: string) => {
        const client = getPublicClient(ctx.profile);
        const skill = await client.publicGet<Skill>(`/v1/skills/${identifier}`);

        if (humanMode) {
          console.log(`\n${chalk.bold(skill.name)}`);
          if (skill.description) {
            console.log(chalk.dim(skill.description));
          }
          console.log();
          if (skill.skill_md_content) {
            console.log(skill.skill_md_content);
          }
        } else {
          output({
            id: skill.id,
            name: skill.name,
            description: skill.description,
            skill_md_content: skill.skill_md_content,
          });
        }
      }),
    );

  skills
    .command("create <file>")
    .description("Create a skill from a JSON spec file")
    .option("--visibility <vis>", "Visibility: private or public", "private")
    .action(
      handleErrors(async (file: string, opts: { visibility: string }) => {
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
        const skill = await client.post<Skill>("/v1/skills", {
          name: spec.name,
          skill_md_content: spec.skill_md_content ?? spec.skill_md ?? "",
          description: spec.description,
          scripts: spec.scripts,
          reference_files: spec.reference_files,
          assets: spec.assets,
          visibility: opts.visibility,
          service_id: spec.service_id,
        });
        outputDetail(skill, `Created: ${skill.name}`);
      }),
    );

  skills
    .command("update <skillId> <file>")
    .description("Update a skill from a JSON spec file")
    .action(
      handleErrors(async (skillId: string, file: string) => {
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
        const skill = await client.patch<Skill>(`/v1/skills/${skillId}`, spec);
        outputDetail(skill, `Updated: ${skill.name}`);
      }),
    );

  skills
    .command("delete <skillId>")
    .description("Delete a skill you own")
    .action(
      handleErrors(async (skillId: string) => {
        const client = getClient(ctx.apiKey, ctx.profile);
        await client.delete(`/v1/skills/${skillId}`);
        outputSuccess(`Deleted skill ${skillId}`);
      }),
    );
}
