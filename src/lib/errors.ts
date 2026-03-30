import type { Command } from "commander";
import { outputError } from "./output.js";

export const EXIT_ERROR = 1;
export const EXIT_AUTH = 2;
export const EXIT_RATE_LIMIT = 3;
export const EXIT_FUNDS = 4;

export class DanubeError extends Error {
  constructor(message: string, public statusCode?: number) {
    super(message);
    this.name = "DanubeError";
  }
}

export class AuthenticationError extends DanubeError {
  constructor(message: string = "Not authenticated. Run 'danube login' to authenticate.") {
    super(message, 401);
    this.name = "AuthenticationError";
  }
}

export class AuthorizationError extends DanubeError {
  constructor(message: string = "Forbidden.") {
    super(message, 403);
    this.name = "AuthorizationError";
  }
}

export class NotFoundError extends DanubeError {
  constructor(message: string, public resource?: string, public identifier?: string) {
    super(message, 404);
    this.name = "NotFoundError";
  }
}

export class ValidationError extends DanubeError {
  constructor(message: string) {
    super(message, 422);
    this.name = "ValidationError";
  }
}

export class RateLimitError extends DanubeError {
  constructor(message: string = "Rate limited.", public retryAfter?: number) {
    super(message, 429);
    this.name = "RateLimitError";
  }
}

export class ConfigurationRequiredError extends DanubeError {
  constructor(
    message: string,
    public serviceName?: string,
    public serviceId?: string,
    public configurationUrl?: string,
  ) {
    super(message, 412);
    this.name = "ConfigurationRequiredError";
  }
}

export class ConnectionError extends DanubeError {
  constructor(message: string = "Failed to connect to the Danube API.") {
    super(message);
    this.name = "ConnectionError";
  }
}

export class TimeoutError extends DanubeError {
  constructor(message: string = "Request timed out.") {
    super(message);
    this.name = "TimeoutError";
  }
}

/**
 * Wraps an async command action with structured error handling.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function handleErrors(fn: (...args: any[]) => Promise<void>): (...args: any[]) => Promise<void> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return async (...args: any[]) => {
    try {
      await fn(...args);
    } catch (e) {
      if (e instanceof ConfigurationRequiredError) {
        outputError("auth_required", e.message, {
          fix: e.serviceName ? `danube connect ${e.serviceName.toLowerCase().replace(/ /g, "-")}` : undefined,
          service_id: e.serviceId,
          configuration_url: e.configurationUrl,
        });
        process.exit(EXIT_AUTH);
      } else if (e instanceof AuthenticationError) {
        outputError("not_authenticated", e.message, { fix: "danube login" });
        process.exit(EXIT_AUTH);
      } else if (e instanceof AuthorizationError) {
        outputError("forbidden", e.message);
        process.exit(EXIT_AUTH);
      } else if (e instanceof RateLimitError) {
        outputError("rate_limited", e.message, { retry_after: e.retryAfter });
        process.exit(EXIT_RATE_LIMIT);
      } else if (e instanceof NotFoundError) {
        outputError("not_found", e.message, { resource: e.resource, identifier: e.identifier });
        process.exit(EXIT_ERROR);
      } else if (e instanceof ValidationError) {
        outputError("validation_error", e.message);
        process.exit(EXIT_ERROR);
      } else if (e instanceof TimeoutError) {
        outputError("timeout", e.message);
        process.exit(EXIT_ERROR);
      } else if (e instanceof ConnectionError) {
        outputError("connection_error", e.message);
        process.exit(EXIT_ERROR);
      } else if (e instanceof DanubeError) {
        outputError("error", e.message);
        process.exit(EXIT_ERROR);
      } else {
        throw e;
      }
    }
  };
}
