import { executeMCP } from "./router";
import { MCPEnvelopeSchema } from "./mcp/envelope.schema";
import type { MCPEnvelope, WorkerEnv } from "./types";

async function parseEnvelope(request: Request): Promise<MCPEnvelope> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    throw {
      code: "INVALID_REQUEST",
      message: "Body inválido",
    };
  }

  const result = MCPEnvelopeSchema.safeParse(body);

  if (!result.success) {
    throw {
      code: "INVALID_REQUEST",
      message: "Envelope MCP inválido",
      details: result.error.flatten(),
    };
  }

  return result.data;
}

export default {
  async fetch(
    request: Request,
    env: WorkerEnv,
    _ctx: ExecutionContext
  ): Promise<Response> {
    if (request.method !== "POST") {
      return new Response("Only POST allowed", { status: 405 });
    }

    try {
      const envelope = await parseEnvelope(request);
      const response = await executeMCP(envelope, env);

      return new Response(JSON.stringify(response), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (error: any) {
      // error MCP crudo por ahora
      return new Response(
        JSON.stringify({
          error: {
            code: error.code ?? "INTERNAL_ERROR",
            message: error.message ?? "Unexpected error",
            details: error.details,
          },
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        },
      );
    }
  },
};
