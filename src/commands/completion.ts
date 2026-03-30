import type { Command } from "commander";
import { handleErrors } from "../lib/errors.js";
import { outputError } from "../lib/output.js";

const BASH_COMPLETION = `#!/usr/bin/env bash
_danube_completions() {
  local cur prev commands
  cur="\${COMP_WORDS[COMP_CWORD]}"
  prev="\${COMP_WORDS[COMP_CWORD-1]}"
  commands="search execute connect login logout whoami tools services workflows skills wallet credentials keys agent config completion"

  case "\${prev}" in
    danube)
      COMPREPLY=($(compgen -W "\${commands}" -- "\${cur}"))
      return 0
      ;;
    tools)
      COMPREPLY=($(compgen -W "info list batch search rate ratings report recommend" -- "\${cur}"))
      return 0
      ;;
    services)
      COMPREPLY=($(compgen -W "list info tools" -- "\${cur}"))
      return 0
      ;;
    workflows)
      COMPREPLY=($(compgen -W "list info run status create update delete" -- "\${cur}"))
      return 0
      ;;
    skills)
      COMPREPLY=($(compgen -W "search get create update delete" -- "\${cur}"))
      return 0
      ;;
    wallet)
      COMPREPLY=($(compgen -W "balance transactions limits set-limits" -- "\${cur}"))
      return 0
      ;;
    credentials)
      COMPREPLY=($(compgen -W "store" -- "\${cur}"))
      return 0
      ;;
    keys)
      COMPREPLY=($(compgen -W "list create rotate revoke" -- "\${cur}"))
      return 0
      ;;
    agent)
      COMPREPLY=($(compgen -W "register info fund" -- "\${cur}"))
      return 0
      ;;
    config)
      COMPREPLY=($(compgen -W "set get profiles" -- "\${cur}"))
      return 0
      ;;
  esac
}
complete -F _danube_completions danube
`;

const ZSH_COMPLETION = `#compdef danube

_danube() {
  local -a commands subcommands
  commands=(
    'search:Find tools via semantic search'
    'execute:Run a tool'
    'connect:Authenticate to a service'
    'login:Log in to Danube'
    'logout:Remove stored credentials'
    'whoami:Show current identity'
    'tools:Inspect tools, ratings, and batch executions'
    'services:Browse and inspect available services'
    'workflows:List, run, and manage workflows'
    'skills:Search, view, and manage skills'
    'wallet:View wallet balance, transactions, and limits'
    'credentials:Store service credentials'
    'keys:Manage API keys'
    'agent:Register and manage autonomous agents'
    'config:Manage CLI configuration'
    'completion:Generate shell completion script'
  )

  _arguments -C \\
    '--human[Human-readable output]' \\
    '--json[Machine-readable JSON output]' \\
    '--api-key[Override API key]:key' \\
    '--profile[Use named profile]:profile' \\
    '-v[Verbose output]' \\
    '-q[Suppress non-essential output]' \\
    '--no-color[Disable colored output]' \\
    '--version[Show version]' \\
    '1:command:->command' \\
    '*::arg:->args'

  case \$state in
    command)
      _describe 'command' commands
      ;;
  esac
}

_danube
`;

const FISH_COMPLETION = `# Fish completions for danube
complete -c danube -f

# Top-level commands
complete -c danube -n '__fish_use_subcommand' -a search -d 'Find tools via semantic search'
complete -c danube -n '__fish_use_subcommand' -a execute -d 'Run a tool'
complete -c danube -n '__fish_use_subcommand' -a connect -d 'Authenticate to a service'
complete -c danube -n '__fish_use_subcommand' -a login -d 'Log in to Danube'
complete -c danube -n '__fish_use_subcommand' -a logout -d 'Remove stored credentials'
complete -c danube -n '__fish_use_subcommand' -a whoami -d 'Show current identity'
complete -c danube -n '__fish_use_subcommand' -a tools -d 'Inspect tools'
complete -c danube -n '__fish_use_subcommand' -a services -d 'Browse services'
complete -c danube -n '__fish_use_subcommand' -a workflows -d 'Manage workflows'
complete -c danube -n '__fish_use_subcommand' -a skills -d 'Search and manage skills'
complete -c danube -n '__fish_use_subcommand' -a wallet -d 'View wallet'
complete -c danube -n '__fish_use_subcommand' -a credentials -d 'Store credentials'
complete -c danube -n '__fish_use_subcommand' -a keys -d 'Manage API keys'
complete -c danube -n '__fish_use_subcommand' -a agent -d 'Register and manage agents'
complete -c danube -n '__fish_use_subcommand' -a config -d 'CLI configuration'
complete -c danube -n '__fish_use_subcommand' -a completion -d 'Shell completions'

# Subcommands
complete -c danube -n '__fish_seen_subcommand_from tools' -a 'info list batch search rate ratings report recommend'
complete -c danube -n '__fish_seen_subcommand_from services' -a 'list info tools'
complete -c danube -n '__fish_seen_subcommand_from workflows' -a 'list info run status create update delete'
complete -c danube -n '__fish_seen_subcommand_from skills' -a 'search get create update delete'
complete -c danube -n '__fish_seen_subcommand_from wallet' -a 'balance transactions limits set-limits'
complete -c danube -n '__fish_seen_subcommand_from credentials' -a 'store'
complete -c danube -n '__fish_seen_subcommand_from keys' -a 'list create rotate revoke'
complete -c danube -n '__fish_seen_subcommand_from agent' -a 'register info fund'
complete -c danube -n '__fish_seen_subcommand_from config' -a 'set get profiles'

# Global options
complete -c danube -l human -d 'Human-readable output'
complete -c danube -l json -d 'Machine-readable JSON output'
complete -c danube -l api-key -x -d 'Override API key'
complete -c danube -l profile -x -d 'Use named profile'
complete -c danube -s v -l verbose -d 'Verbose output'
complete -c danube -s q -l quiet -d 'Suppress non-essential output'
complete -c danube -l no-color -d 'Disable colored output'
complete -c danube -l version -d 'Show version'
`;

export function register(program: Command): void {
  program
    .command("completion <shell>")
    .description("Generate shell completion script (bash, zsh, fish)")
    .addHelpText("after", "\nExamples:\n  $ danube completion bash >> ~/.bashrc\n  $ danube completion zsh >> ~/.zshrc\n  $ danube completion fish > ~/.config/fish/completions/danube.fish")
    .action(
      handleErrors(async (shell: string) => {
        switch (shell) {
          case "bash":
            console.log(BASH_COMPLETION);
            break;
          case "zsh":
            console.log(ZSH_COMPLETION);
            break;
          case "fish":
            console.log(FISH_COMPLETION);
            break;
          default:
            outputError("invalid_input", `Unsupported shell: ${shell}. Use bash, zsh, or fish.`);
            process.exit(1);
        }
      }),
    );
}
