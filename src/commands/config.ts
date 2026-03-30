import type { Command } from "commander";
import chalk from "chalk";
import { ctx } from "../index.js";
import { configGet, configSet, listProfiles } from "../lib/config.js";
import { handleErrors } from "../lib/errors.js";
import { humanMode, output } from "../lib/output.js";

export function register(program: Command): void {
  const config = program.command("config").description("Manage CLI configuration.");

  config
    .command("set <key> <value>")
    .description("Set a config value")
    .action(
      handleErrors(async (key: string, value: string) => {
        configSet(key, value, ctx.profile);
        if (humanMode) {
          console.log(`${chalk.green("✓")} Set ${key} = ${value} (profile: ${ctx.profile})`);
        } else {
          output({ key, value, profile: ctx.profile });
        }
      }),
    );

  config
    .command("get <key>")
    .description("Get a config value")
    .action(
      handleErrors(async (key: string) => {
        const value = configGet(key, ctx.profile);
        if (humanMode) {
          if (value !== undefined) {
            console.log(`  ${chalk.cyan(key + ":")} ${value}`);
          } else {
            console.log(`  ${chalk.cyan(key + ":")} ${chalk.dim("(not set)")}`);
          }
        } else {
          output({ key, value: value ?? null });
        }
      }),
    );

  config
    .command("profiles")
    .description("List available profiles")
    .action(
      handleErrors(async () => {
        const names = listProfiles();
        if (humanMode) {
          if (!names.length) {
            console.log(chalk.dim("  No profiles configured. Run 'danube login' to create one."));
          } else {
            for (const name of names) {
              const marker = name === ctx.profile ? ` ${chalk.green("●")}` : "";
              console.log(`  ${name}${marker}`);
            }
          }
        } else {
          output({ profiles: names, active: ctx.profile });
        }
      }),
    );
}
