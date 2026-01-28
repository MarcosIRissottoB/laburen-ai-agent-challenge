import type { Plan, PlannerContext } from "./planner-types";
import { validatePlan } from "./planner-types";

const DEFAULT_TIMEOUT_MS = 30_000;

function config() {
  const url = process.env.LLM_API_URL || process.env.OPENAI_API_URL || "";
  const key = process.env.LLM_API_KEY || process.env.OPENAI_API_KEY || "";
  const timeout = Number(process.env.LLM_PLANNER_TIMEOUT_MS || DEFAULT_TIMEOUT_MS);
  return { url, key, timeout };
}

function buildPrompt(message: string, context: PlannerContext): string {
  const hasCart = context.hasCart ? "sí" : "no";
  return `Eres un asistente que decide una sola acción por turno. El usuario escribe en un chat de ventas.

Estado actual: tiene carrito=${hasCart}, flowState=${context.flowState}.

Mensaje del usuario: "${message}"

Responde ÚNICAMENTE con un objeto JSON válido, sin texto extra. Una de estas acciones:
- list_products: listar/buscar productos. arguments: {} o {"q": "término"}
- get_product: ver detalle de un producto. arguments: {"id": "p1"}
- create_cart: crear carrito. arguments: {}
- add_item_to_cart: agregar al carrito. arguments: {"productId": "p1", "quantity": 2}
- update_cart_item: cambiar cantidad o quitar (quantity 0). arguments: {"productId": "p1", "quantity": 0 o número}
- get_cart: ver carrito. arguments: {}
- handoff: derivar a humano. arguments: {}
- respond: responder sin llamar sistema. arguments: {"message": "tu respuesta al usuario"}

Formato: {"action": "<una de las anteriores>", "arguments": { ... }}`;
}

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(trimmed.slice(start, end + 1)) as unknown;
  } catch {
    return null;
  }
}

export type Planner = {
  plan(messageContent: string, context: PlannerContext): Promise<Plan | null>;
};

export async function plan(
  messageContent: string,
  context: PlannerContext,
  correlationId?: string
): Promise<Plan | null> {
  const { url, key, timeout } = config();
  if (!url || !key) return null;

  const prompt = buildPrompt(messageContent, context);
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeout);

  try {
    const body: Record<string, unknown> =
      url.includes("openai.com") || url.includes("api.openai.com")
        ? {
            model: process.env.LLM_MODEL || "gpt-4o-mini",
            messages: [{ role: "user" as const, content: prompt }],
            temperature: 0.1,
          }
        : {
            model: process.env.LLM_MODEL || "default",
            prompt,
            max_tokens: 500,
          };

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify(body),
      signal: ac.signal,
    });
    clearTimeout(t);

    const data = (await res.json()) as unknown;
    let text = "";
    if (typeof data === "object" && data !== null) {
      const obj = data as Record<string, unknown>;
      if (Array.isArray(obj.choices) && obj.choices[0]) {
        const first = obj.choices[0] as { message?: { content?: unknown }; text?: unknown };
        const content = first.message?.content ?? first.text;
        text = typeof content === "string" ? content : "";
      } else if (typeof obj.response === "string") {
        text = obj.response;
      }
    }
    if (!text) return null;
    const parsed = extractJson(text);
    return validatePlan(parsed);
  } catch {
    clearTimeout(t);
    return null;
  }
}

export const llmPlanner: Planner = {
  plan(messageContent, context) {
    return plan(messageContent, context);
  },
};
