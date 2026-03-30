import type { Command } from "commander";
import chalk from "chalk";
import { createInterface } from "node:readline";
import { ctx } from "../index.js";
import { getClient } from "../lib/api.js";
import { readStdin } from "../lib/compat.js";
import { handleErrors } from "../lib/errors.js";
import { humanMode, outputError, outputSuccess } from "../lib/output.js";
import type { CredentialStoreResult, Service } from "../lib/types.js";

async function promptSecret(prompt: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stderr });
  return new Promise((resolve) => {
    process.stderr.write(prompt);
    // Note: Bun readline doesn't support hiding input natively yet
    rl.question("", (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

export function register(program: Command): void {
  program
    .command("connect <service>")
    .description("Authenticate to a service (interactive). See also: credentials store")
    .addHelpText("after", "\nExamples:\n  $ danube connect gmail\n  $ danube connect openai")
    .action(
      handleErrors(async (service: string) => {
        const client = getClient(ctx.apiKey, ctx.profile);

        // Fetch public services and filter by name match
        const allServices = await client.publicGet<Service[]>("/v1/services/public");
        const query = service.toLowerCase();

        // Try exact match first (name or ID), then substring match
        let target = allServices.find(
          (s) => s.name.toLowerCase() === query || s.id === service,
        );
        if (!target) {
          const matches = allServices.filter(
            (s) => s.name.toLowerCase().includes(query) || (s.description ?? "").toLowerCase().includes(query),
          );
          if (matches.length) {
            target = matches[0];
          }
        }

        if (!target) {
          outputError("not_found", `No service found matching '${service}'`);
          process.exit(1);
        }

        if (humanMode) {
          console.log(`\nConnecting to ${chalk.bold(target.name)}...`);
          console.log(`  Service ID: ${chalk.dim(target.id)}`);
          console.log();
        }

        // Prompt for API key credential
        let apiKeyValue: string;
        if (humanMode) {
          apiKeyValue = await promptSecret("  Enter API key: ");
        } else {
          apiKeyValue = (await readStdin()).trim();
          if (!apiKeyValue) {
            outputError("invalid_input", "No credential provided on stdin");
            process.exit(1);
          }
        }

        const result = await client.post<CredentialStoreResult>("/v1/credentials/store", {
          service_id: target.id,
          credential_type: "api_key",
          credential_value: apiKeyValue,
        });

        outputSuccess(`Connected to ${target.name}`, {
          service_id: target.id,
          credential_type: "api_key",
        });
      }),
    );
}
