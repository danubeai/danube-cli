import type { Command } from "commander";
import { createInterface } from "node:readline";
import { ctx } from "../index.js";
import { getClient } from "../lib/api.js";
import { readStdin } from "../lib/compat.js";
import { handleErrors } from "../lib/errors.js";
import { humanMode, outputError, outputSuccess } from "../lib/output.js";
import type { CredentialStoreResult } from "../lib/types.js";

export function register(program: Command): void {
  const credentials = program.command("credentials").description("Store service credentials.");

  credentials
    .command("store <serviceId>")
    .description("Store a credential for a service")
    .option("--type <type>", "Credential type: api_key, bearer, oauth", "api_key")
    .action(
      handleErrors(async (serviceId: string, opts: { type: string }) => {
        let credentialValue: string;

        if (humanMode) {
          const rl = createInterface({ input: process.stdin, output: process.stderr });
          credentialValue = await new Promise((resolve) => {
            process.stderr.write("  Enter credential value: ");
            rl.question("", (answer) => {
              rl.close();
              resolve(answer.trim());
            });
          });
        } else {
          credentialValue = (await readStdin()).trim();
          if (!credentialValue) {
            outputError("invalid_input", "No credential provided on stdin");
            process.exit(1);
          }
        }

        const client = getClient(ctx.apiKey, ctx.profile);
        const result = await client.post<CredentialStoreResult>("/v1/credentials/store", {
          service_id: serviceId,
          credential_type: opts.type,
          credential_value: credentialValue,
        });

        outputSuccess(`Credential stored for ${result.service_name ?? serviceId}`, {
          service_id: result.service_id,
          credential_type: result.credential_type,
        });
      }),
    );
}
