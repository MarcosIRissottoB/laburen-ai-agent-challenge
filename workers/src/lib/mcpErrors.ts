import { MCPResponse } from "../types";

export type MCPError = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export function createMCPError(
  code: string,
  message: string,
  details?: unknown,
): MCPError {
  return { error: { code, message, details } };
}

export const Errors = {
  INVALID_REQUEST: (details?: unknown) =>
    createMCPError("INVALID_REQUEST", "Envelope MCP inválido", details),

  INVALID_ARGUMENTS: (details?: unknown) =>
    createMCPError(
      "INVALID_ARGUMENTS",
      "Argumentos inválidos para la función MCP",
      details,
    ),

  FUNCTION_NOT_FOUND: (fn: string) =>
    createMCPError("FUNCTION_NOT_FOUND", `Función MCP no soportada: ${fn}`),

  PRODUCT_NOT_FOUND: () =>
    createMCPError("PRODUCT_NOT_FOUND", "Producto no encontrado"),

  CART_NOT_FOUND: () =>
    createMCPError("CART_NOT_FOUND", "Carrito no encontrado"),

  OUT_OF_STOCK: () => createMCPError("OUT_OF_STOCK", "Stock insuficiente"),

  HANDOFF_REQUIRED: () =>
    createMCPError("HANDOFF_REQUIRED", "Derivación a humano requerida"),

  INTERNAL_ERROR: () => createMCPError("INTERNAL_ERROR", "Error interno"),
};

// --- HTTP mapping ---

const MCP_ERROR_HTTP_MAP: Record<string, number> = {
  INVALID_REQUEST: 400,
  INVALID_ARGUMENTS: 400,
  FUNCTION_NOT_FOUND: 404,
  PRODUCT_NOT_FOUND: 404,
  CART_NOT_FOUND: 404,
  OUT_OF_STOCK: 409,
  HANDOFF_REQUIRED: 409,
  INTERNAL_ERROR: 500,
};

export function mapMCPErrorToHttp(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "error" in error &&
    typeof (error as any).error === "object" &&
    "code" in (error as any).error &&
    "message" in (error as any).error
  ) {
    const mcpError = error as MCPError;

    return {
      status: MCP_ERROR_HTTP_MAP[mcpError.error.code] ?? 500,
      body: {
        error: mcpError.error.code,
        message: mcpError.error.message,
        details: mcpError.error.details,
      },
    };
  }

  return {
    status: 500,
    body: {
      error: "INTERNAL_ERROR",
      message: "Error inesperado",
    },
  };
}

export function mcpError(
  code: string,
  message: string,
  details?: unknown,
): MCPResponse {
  return {
    error: { code, message, details },
  };
}
