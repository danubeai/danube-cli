import type { Command } from "commander";
import chalk from "chalk";
import { ctx } from "../index.js";
import { getClient } from "../lib/api.js";
import { handleErrors } from "../lib/errors.js";
import { humanMode, output, outputDetail, outputError, outputSuccess, outputTable } from "../lib/output.js";
import type { SpendingLimits, Transaction, WalletBalance } from "../lib/types.js";

export function register(program: Command): void {
  const wallet = program.command("wallet").description("View wallet balance, transactions, and spending limits.");

  wallet
    .command("balance")
    .description("Show USDC wallet balance")
    .action(
      handleErrors(async () => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const bal = await client.get<WalletBalance>("/v1/wallet/balance");

        if (humanMode) {
          console.log(`\n  ${chalk.bold("Balance:")} $${bal.balance_dollars.toFixed(2)} USDC`);
          console.log(chalk.dim(`  Lifetime spent: $${(bal.lifetime_spent_cents / 100).toFixed(2)}`));
          console.log(chalk.dim(`  Lifetime deposited: $${(bal.lifetime_deposited_cents / 100).toFixed(2)}`));
          console.log();
        } else {
          output({
            balance_cents: bal.balance_cents,
            balance_dollars: bal.balance_dollars,
            lifetime_spent_cents: bal.lifetime_spent_cents,
            lifetime_deposited_cents: bal.lifetime_deposited_cents,
          });
        }
      }),
    );

  wallet
    .command("transactions")
    .description("View transaction history")
    .option("--limit <n>", "Number of transactions", "20")
    .option("--offset <n>", "Offset for pagination", "0")
    .action(
      handleErrors(async (opts: { limit: string; offset: string }) => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const result = await client.get<{ transactions: Transaction[] }>("/v1/wallet/transactions", {
          limit: opts.limit,
          offset: opts.offset,
        });

        outputTable(
          (result.transactions ?? result) as Transaction[],
          [
            { header: "ID", key: "id", style: "dim" },
            { header: "Type", key: "type" },
            { header: "Amount", key: "amount_cents" },
            { header: "Balance After", key: "balance_after_cents" },
            { header: "Date", key: "created_at" },
          ],
          "Transactions",
        );
      }),
    );

  wallet
    .command("limits")
    .description("View spending limits")
    .action(
      handleErrors(async () => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const limits = await client.get<SpendingLimits>("/v1/x402/settings");
        outputDetail(limits, "Spending Limits");
      }),
    );

  wallet
    .command("set-limits")
    .description("Update spending limits (amounts in USDC atomic units, 1 USDC = 1,000,000)")
    .option("--max-per-call <atomic>", "Max per call in atomic units (0-5,000,000)")
    .option("--daily-limit <atomic>", "Daily limit in atomic units (0 to remove limit)")
    .action(
      handleErrors(async (opts: { maxPerCall?: string; dailyLimit?: string }) => {
        if (!opts.maxPerCall && !opts.dailyLimit) {
          outputError("invalid_input", "Provide at least one of --max-per-call or --daily-limit");
          process.exit(1);
        }

        const body: Record<string, number | undefined> = {};
        if (opts.maxPerCall) body.max_per_call_atomic = parseInt(opts.maxPerCall, 10);
        if (opts.dailyLimit) body.daily_limit_atomic = parseInt(opts.dailyLimit, 10);

        const client = getClient(ctx.apiKey, ctx.profile);
        const limits = await client.put<SpendingLimits>("/v1/x402/settings", body);
        outputDetail(limits, "Updated Spending Limits");
      }),
    );
}
