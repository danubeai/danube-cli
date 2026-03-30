import { Command } from "commander";
import { setHumanMode, setQuietMode } from "./lib/output.js";
import { VERSION } from "./lib/version.js";

export interface GlobalContext {
  human: boolean;
  apiKey?: string;
  profile: string;
  verbose: boolean;
  quiet: boolean;
  noColor: boolean;
}

export const ctx: GlobalContext = {
  human: false,
  apiKey: undefined,
  profile: "default",
  verbose: false,
  quiet: false,
  noColor: false,
};

export function main(): void {
  const program = new Command();

  program
    .name("danube")
    .description(
      "Danube CLI — agent-first tool infrastructure.\n\n" +
        "search → find tools. execute → run them. connect → authenticate.\n\n" +
        "Bias toward action: run 'danube search <task>', then 'danube execute <slug>'.",
    )
    .version(VERSION, "--version", "Show version")
    .option("--human", "Human-readable output (tables, colors)")
    .option("--json", "Machine-readable JSON output")
    .option("--api-key <key>", "Override API key (env: DANUBE_API_KEY)")
    .option("--profile <name>", "Use named profile", "default")
    .option("-v, --verbose", "Verbose output", false)
    .option("-q, --quiet", "Suppress non-essential output", false)
    .option("--no-color", "Disable colored output", false)
    .hook("preAction", (thisCommand) => {
      const opts = thisCommand.opts();
      // Auto-detect human mode: TTY by default, --human forces on, --json forces off
      if (opts.json) {
        ctx.human = false;
      } else if (opts.human) {
        ctx.human = true;
      } else {
        ctx.human = process.stdout.isTTY === true;
      }
      ctx.apiKey = opts.apiKey;
      ctx.profile = opts.profile;
      ctx.verbose = opts.verbose;
      ctx.quiet = opts.quiet;
      ctx.noColor = opts.noColor ?? opts.color === false;
      setHumanMode(ctx.human);
      setQuietMode(ctx.quiet);
    });

  // Register commands (dynamic imports to keep startup fast)
  registerCommands(program);

  program.parse(process.argv);
}

function registerCommands(program: Command): void {
  // Top-level commands
  require("./commands/auth.js").register(program);
  require("./commands/search.js").register(program);
  require("./commands/execute.js").register(program);
  require("./commands/connect.js").register(program);
  require("./commands/completion.js").register(program);

  // Subcommand groups
  require("./commands/tools.js").register(program);
  require("./commands/services.js").register(program);
  require("./commands/workflows.js").register(program);
  require("./commands/skills.js").register(program);
  require("./commands/wallet.js").register(program);
  require("./commands/credentials.js").register(program);
  require("./commands/keys.js").register(program);
  require("./commands/agent.js").register(program);
  require("./commands/config.js").register(program);
}
