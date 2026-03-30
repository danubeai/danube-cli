# Danube CLI

The official command-line interface for [Danube](https://danubeai.com) — search, execute, and manage AI tools from your terminal.

## Install

```bash
npm install -g danube-cli
```

Or run without installing:

```bash
npx danube-cli search "send email"
```

## Quick Start

```bash
# Authenticate
danube login

# Find tools
danube search "send email"

# Execute a tool
danube execute "Gmail - Send Email" -d '{"to": "user@example.com", "subject": "Hello"}'

# Get tool schema before executing
danube execute "Gmail - Send Email" --get-schema
```

## Commands

| Command | Description |
|---------|-------------|
| `danube login` | Authenticate via browser or `--api-key` |
| `danube search <query>` | Find tools by description |
| `danube execute <tool> -d <json>` | Run a tool |
| `danube connect <service>` | Store credentials for a service |
| `danube tools info <tool>` | View tool details and parameters |
| `danube tools batch <file>` | Batch execute up to 10 tools |
| `danube tools rate <tool> <1-5>` | Rate a tool |
| `danube tools recommend <tool>` | Get recommendations |
| `danube services list [query]` | Browse available services |
| `danube services tools <id>` | List tools for a service |
| `danube workflows list` | Browse workflows |
| `danube workflows run <id> -d <json>` | Execute a workflow |
| `danube skills search <query>` | Find agent skills |
| `danube skills get <name>` | View skill content |
| `danube wallet balance` | Check USDC balance |
| `danube keys list` | Manage API keys |
| `danube agent register <name> <email>` | Register an autonomous agent |

## Data Input

The `-d` flag accepts multiple formats:

```bash
# Inline JSON
danube execute tool-name -d '{"key": "value"}'

# From file
danube execute tool-name -d @params.json

# From stdin
echo '{"key": "value"}' | danube execute tool-name -d -
```

## Output

- **Terminal (TTY)**: Human-readable tables and colors by default
- **Piped/redirected**: JSON by default
- `--json`: Force JSON output
- `--human`: Force human-readable output
- `--quiet`: Suppress all output

## Authentication

```bash
# Interactive browser login
danube login

# Save an existing API key
danube login --api-key dk_your_key

# Environment variable (for CI/CD)
export DANUBE_API_KEY=dk_your_key

# Per-command override
danube search "weather" --api-key dk_your_key
```

## Shell Completions

```bash
danube completion bash >> ~/.bashrc
danube completion zsh >> ~/.zshrc
danube completion fish > ~/.config/fish/completions/danube.fish
```

## Links

- [Documentation](https://docs.danubeai.com/cli/installation)
- [Dashboard](https://danubeai.com/dashboard)
- [MCP Server](https://docs.danubeai.com/quickstart)

## License

MIT
