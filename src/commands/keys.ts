import type { Command } from "commander";
import { ctx } from "../index.js";
import { getClient } from "../lib/api.js";
import { handleErrors } from "../lib/errors.js";
import { outputDetail, outputSuccess, outputTable } from "../lib/output.js";
import type { ApiKeyInfo } from "../lib/types.js";

export function register(program: Command): void {
  const keys = program.command("keys").description("Manage API keys.");

  keys
    .command("list")
    .description("List all API keys")
    .action(
      handleErrors(async () => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const result = await client.get<ApiKeyInfo[]>("/v1/api-keys");

        outputTable(
          result,
          [
            { header: "ID", key: "id", style: "dim" },
            { header: "Name", key: "name", style: "bold" },
            { header: "Prefix", key: "key_prefix" },
            { header: "Created", key: "created_at" },
            { header: "Last Used", key: "last_used" },
          ],
          "API Keys",
        );
      }),
    );

  keys
    .command("create <name>")
    .description("Create a new API key")
    .action(
      handleErrors(async (name: string) => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const key = await client.post<ApiKeyInfo>("/v1/api-keys", { name });
        outputDetail(
          {
            id: key.id,
            name: key.name,
            key: key.key,
            key_prefix: key.key_prefix,
          },
          `Created API Key: ${key.name}`,
        );
      }),
    );

  keys
    .command("rotate <keyId>")
    .description("Rotate an API key (generates new key material)")
    .action(
      handleErrors(async (keyId: string) => {
        const client = getClient(ctx.apiKey, ctx.profile);
        const key = await client.post<ApiKeyInfo>(`/v1/api-keys/${keyId}/rotate`);
        outputDetail(
          {
            id: key.id,
            name: key.name,
            key: key.key,
            key_prefix: key.key_prefix,
          },
          "Rotated API Key",
        );
      }),
    );

  keys
    .command("revoke <keyId>")
    .description("Revoke an API key")
    .action(
      handleErrors(async (keyId: string) => {
        const client = getClient(ctx.apiKey, ctx.profile);
        await client.delete(`/v1/api-keys/${keyId}`);
        outputSuccess(`Revoked API key ${keyId}`);
      }),
    );
}
