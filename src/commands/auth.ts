import type { Command } from "commander";
import chalk from "chalk";
import { createInterface } from "node:readline";
import { ctx } from "../index.js";
import { ApiClient, getClient } from "../lib/api.js";
import { openUrl, sleep } from "../lib/compat.js";
import { getBaseUrl, removeApiKey, saveApiKey } from "../lib/config.js";
import { handleErrors } from "../lib/errors.js";
import { humanMode, output, outputError, outputSuccess } from "../lib/output.js";
import type { DeviceCodeResponse } from "../lib/types.js";

export function register(program: Command): void {
  program
    .command("login")
    .description("Log in to Danube (device code flow, or --api-key to save a key directly)")
    .option("--api-key <key>", "Save an existing API key instead of using device code flow")
    .addHelpText("after", "\nExamples:\n  $ danube login                        # Interactive browser flow\n  $ danube login --api-key dk_xxx       # Save an existing key\n  $ DANUBE_API_KEY=dk_xxx danube whoami  # Use without saving")
    .action(
      handleErrors(async (opts: { apiKey?: string }) => {
        // Direct API key login
        if (opts.apiKey) {
          const baseUrl = getBaseUrl(ctx.profile);
          const client = new ApiClient(baseUrl, opts.apiKey);
          try {
            await client.get<Record<string, unknown>>("/v1/identity/api");
          } catch {
            outputError("invalid_key", "API key is invalid or could not be verified.");
            process.exit(1);
          }
          saveApiKey(opts.apiKey, ctx.profile);
          outputSuccess(`API key saved to profile '${ctx.profile}'`);
          return;
        }

        const baseUrl = getBaseUrl(ctx.profile);
        const client = new ApiClient(baseUrl);

        // Request device code
        const data = await client.publicPost<DeviceCodeResponse>("/v1/auth/device/code", {
          client_name: "danube-cli",
        });

        // Display code
        if (humanMode) {
          console.log();
          console.log(chalk.bold("  Enter this code:"));
          console.log();
          console.log(`    ${chalk.bold.white.bgCyan(` ${data.user_code} `)}`);
          console.log();
          console.log(chalk.dim(`  ${data.verification_url}`));
          console.log();
        } else {
          output({
            user_code: data.user_code,
            verification_url: data.verification_url,
            expires_in: data.expires_in,
          });
        }

        // Prompt to open browser
        const url = `${data.verification_url}?code=${data.user_code}`;
        if (humanMode) {
          const rl = createInterface({ input: process.stdin, output: process.stderr });
          await new Promise<void>((resolve) => {
            rl.question(chalk.dim("  Press Enter to open browser..."), () => {
              rl.close();
              resolve();
            });
          });
          openUrl(url);
          console.log(chalk.dim("  Waiting for authorization..."));
        } else {
          openUrl(url);
        }

        // Poll for token
        const start = Date.now();
        const expiresMs = data.expires_in * 1000;
        const intervalMs = data.interval * 1000;

        while (Date.now() - start < expiresMs) {
          await sleep(intervalMs);

          try {
            const tokenData = await client.publicPost<{ api_key: string; key_prefix?: string }>(
              "/v1/auth/device/token",
              { device_code: data.device_code },
            );

            saveApiKey(tokenData.api_key, ctx.profile);

            if (humanMode) {
              console.log(`\n${chalk.green("✓")} Authenticated successfully!`);
              console.log(`  API key saved to profile ${chalk.cyan(ctx.profile)}`);
              console.log();
              console.log(chalk.bold("  Next steps:"));
              console.log(`  ${chalk.dim("$")} danube search "send email"     ${chalk.dim("# Find tools")}`);
              console.log(`  ${chalk.dim("$")} danube execute <tool> -d '{}'  ${chalk.dim("# Run a tool")}`);
              console.log(`  ${chalk.dim("$")} danube services list           ${chalk.dim("# Browse services")}`);
              console.log();
            } else {
              output({
                success: true,
                key_prefix: tokenData.key_prefix ?? tokenData.api_key.slice(0, 8),
              });
            }
            return;
          } catch (e: unknown) {
            const err = e as { statusCode?: number };
            if (err.statusCode === 428) {
              // Still pending
              if (humanMode) {
                process.stdout.write(chalk.dim("."));
              }
              continue;
            }
            if (err.statusCode === 410) {
              outputError("expired", "Device code expired. Please try again.", { fix: "danube login" });
              process.exit(1);
            }
            throw e;
          }
        }

        outputError("timeout", "Login timed out. Please try again.", { fix: "danube login" });
        process.exit(1);
      }),
    );

  program
    .command("logout")
    .description("Remove stored credentials")
    .action(
      handleErrors(async () => {
        removeApiKey(ctx.profile);
        outputSuccess(`Logged out from profile '${ctx.profile}'`);
      }),
    );

  program
    .command("whoami")
    .description("Show current identity")
    .action(
      handleErrors(async () => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const identity = await client.get<Record<string, unknown>>("/v1/identity/api");

        if (humanMode) {
          console.log();
          const aboutMe = identity.about_me as Record<string, unknown> | undefined;
          if (aboutMe?.name) console.log(`  ${chalk.cyan("Name:")} ${aboutMe.name}`);
          if (aboutMe?.role) console.log(`  ${chalk.cyan("Role:")} ${aboutMe.role}`);
          console.log(`  ${chalk.cyan("Profile:")} ${ctx.profile}`);
          if (Object.keys(identity).length === 0) {
            console.log(chalk.dim("  No identity attributes set yet."));
          }
          console.log();
        } else {
          output({
            identity,
            profile: ctx.profile,
          });
        }
      }),
    );
}
