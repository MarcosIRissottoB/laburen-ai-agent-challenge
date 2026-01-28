import type { MCPEnvelope, MCPError, MCPResponse, WorkerEnv } from "./types";
import { handlers } from "./mcp/handlers";
import { Errors } from "./lib/mcpErrors";

type HandlerFn = (
  args?: Record<string, unknown>,
  env?: WorkerEnv
) => Promise<unknown>;

function assertHandler(handler: unknown): asserts handler is HandlerFn {
  if (typeof handler !== "function") {
    throw Errors.INTERNAL_ERROR();
  }
}

/**
 * Formats an error into an MCPError object.
 * Preserva code/message cuando el handler lanza { code, message } (p. ej. NOT_FOUND, OUT_OF_STOCK).
 */
function formatError(err: unknown): MCPError {
  if (err instanceof Error) {
    return {
      error: {
        code: (err as { code?: string }).code ?? "INTERNAL_ERROR",
        message: err.message,
        details: (err as { details?: unknown }).details,
      },
    };
  }
  const o = err as { code?: string; message?: string; details?: unknown } | null;
  if (o && typeof o === "object" && typeof o.code === "string") {
    return {
      error: {
        code: o.code,
        message: o.message ?? "Error",
        details: o.details,
      },
    };
  }
  return {
    error: {
      code: "INTERNAL_ERROR",
      message: "Error interno",
    },
  };
}

/**
 * Executes an MCP function from the given envelope.
 * env se usa para D1 en list_products / get_product y en add_item_to_cart (decreaseStock).
 */
export async function executeMCP(
  envelope: MCPEnvelope,
  env: WorkerEnv
): Promise<MCPResponse> {
  if (!envelope?.function) {
    return Errors.INVALID_REQUEST();
  }

  if (envelope.arguments && typeof envelope.arguments !== "object") {
    return Errors.INVALID_REQUEST();
  }

  const handler = handlers[envelope.function];

  if (!handler) {
    return Errors.FUNCTION_NOT_FOUND(envelope.function);
  }

  assertHandler(handler);

  try {
    const result = await handler(envelope.arguments, env);
    return { result };
  } catch (err) {
    return formatError(err);
  }
}
