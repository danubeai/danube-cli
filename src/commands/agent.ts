import type { Command } from "commander";
import chalk from "chalk";
import { ctx } from "../index.js";
import { ApiClient, getClient } from "../lib/api.js";
import { openUrl } from "../lib/compat.js";
import { getBaseUrl } from "../lib/config.js";
import { handleErrors } from "../lib/errors.js";
import { humanMode, outputDetail, outputError } from "../lib/output.js";
import type { AgentFundResponse, AgentInfo, AgentRegistration } from "../lib/types.js";

export function register(program: Command): void {
  const agent = program.command("agent").description("Register and manage autonomous agents.");

  agent
    .command("register <name> <email>")
    .description("Register a new autonomous agent (no auth required)")
    .action(
      handleErrors(async (name: string, email: string) => {
        const client = new ApiClient(getBaseUrl(ctx.profile));
        const result = await client.publicPost<AgentRegistration>("/v1/agents", {
          name,
          operator_email: email,
        });

        if (humanMode) {
          console.log(`\n${chalk.green("✓")} Agent registered!`);
          console.log(`  ${chalk.cyan("Agent ID:")} ${result.agent_id}`);
          console.log(`  ${chalk.cyan("API Key:")} ${chalk.bold(result.api_key)}`);
          console.log(chalk.dim("  Save this API key — it won't be shown again."));
          if (result.deposit_address) {
            console.log(`  ${chalk.cyan("Deposit Address:")} ${result.deposit_address}`);
          }
          console.log();
        } else {
          outputDetail(result, "Agent Registration");
        }
      }),
    );

  agent
    .command("info")
    .description("Show current agent info and wallet balance")
    .action(
      handleErrors(async () => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const info = await client.get<AgentInfo>("/v1/agents/me");
        outputDetail(info, info.name);
      }),
    );

  agent
    .command("fund")
    .description("Fund agent wallet via card or crypto")
    .option("--method <method>", "Funding method: card_checkout or crypto", "card_checkout")
    .option("--amount <cents>", "Amount in cents (required for card_checkout, min 100)")
    .action(
      handleErrors(async (opts: { method: string; amount?: string }) => {
        const client = getClient(ctx.apiKey, ctx.profile);

        if (opts.method === "card_checkout" && !opts.amount) {
          outputError("invalid_input", "Amount is required for card_checkout (e.g. --amount 500 for $5.00)");
          process.exit(1);
        }

        const result = await client.post<AgentFundResponse>("/v1/agents/wallets/fund", {
          method: opts.method,
          amount_cents: opts.amount ? parseInt(opts.amount, 10) : undefined,
        });

        if (humanMode && result.checkout_url) {
          console.log(`\n${chalk.green("✓")} Checkout created`);
          console.log(`  ${chalk.cyan("Open:")} ${result.checkout_url}`);
          openUrl(result.checkout_url);
          console.log();
        } else if (humanMode && result.deposit_address) {
          console.log(`\n${chalk.green("✓")} Send USDC to:`);
          console.log(`  ${chalk.cyan("Address:")} ${result.deposit_address}`);
          if (result.network) console.log(`  ${chalk.cyan("Network:")} ${result.network}`);
          console.log();
        } else {
          outputDetail(result, "Fund Wallet");
        }
      }),
    );
}
