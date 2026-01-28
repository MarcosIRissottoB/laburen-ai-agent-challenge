import type { FlowState } from "./state";
import {
  getOrCreateState,
  setCartId,
  setCartItemCount,
  setFlowState,
  setLastIntent,
  setLastProductsShown,
} from "./state";
import { buildPlannerContext } from "./context";
import { getPlanner } from "./planner";
import type { Plan } from "./planner-types";
import { classifyIntent } from "./intent";
import {
  listProducts,
  getProduct,
  createCart,
  addItemToCart,
  updateCartItem,
  getCart,
  handoff,
  MCPClientError,
  type ProductItem,
  type Cart,
} from "./mcp-client";
import {
  logMessageReceived,
  logPlanGenerated,
  logPlanInvalid,
  logMCPExecuted,
  logError,
} from "./logger";

export type OrchestratorResult = {
  reply: string;
  tags: string[];
  conversationId: string;
  flowState: FlowState;
  /** Mensaje resumen para el humano en handoff; el webhook lo envía al CRM antes del reply. */
  handoffSummary?: string;
};

const FALLBACK_REPLY =
  "¿En qué te ayudo? Podés explorar productos, crear o editar tu carrito, o pedir hablar con un operador.";

export async function orchestrate(
  conversationId: string,
  messageContent: string
): Promise<OrchestratorResult> {
  const state = getOrCreateState(conversationId);
  const tags: string[] = [];

  logMessageReceived(conversationId, (messageContent || "").length);

  const planner = getPlanner();
  const context = buildPlannerContext(state);

  let plan: Plan | null = null;
  try {
    plan = await planner.plan(messageContent, context);
  } catch {
    logPlanInvalid(conversationId);
    return fallback(conversationId, state.flowState);
  }

  if (!plan) {
    logPlanInvalid(conversationId);
    return fallback(conversationId, state.flowState);
  }

  logPlanGenerated(conversationId, plan.action);
  setLastIntent(conversationId, intentLabel(classifyIntent(messageContent, { hasCart: state.cartId !== null })));

  try {
    if (plan.action === "respond") {
      const msg = typeof plan.arguments?.message === "string" ? plan.arguments.message : FALLBACK_REPLY;
      setFlowState(conversationId, "F");
      return { reply: msg, tags: [], conversationId, flowState: "F" };
    }

    if (plan.action === "handoff") {
      const handoffSummary = buildHandoffSummary(getOrCreateState(conversationId));
      await handoff();
      logMCPExecuted(conversationId, "handoff");
      setFlowState(conversationId, "H");
      tags.push("derivación");
      return {
        reply: "Te estoy derivando con un operador. En un momento te atienden.",
        tags,
        conversationId,
        flowState: "H",
        handoffSummary,
      };
    }

    if (plan.action === "list_products") {
      const q = typeof plan.arguments?.q === "string" ? plan.arguments.q : undefined;
      const res = await listProducts(q);
      logMCPExecuted(conversationId, "list_products");
      const items = res.items || [];
      setLastProductsShown(conversationId, items.map((p) => p.id));
      setFlowState(conversationId, "E");
      tags.push("productos explorados");
      if (items.length === 0) {
        return {
          reply: "No encontré productos con esa búsqueda. ¿Querés que te muestre todos?",
          tags,
          conversationId,
          flowState: "E",
        };
      }
      return {
        reply: formatProductList(items),
        tags,
        conversationId,
        flowState: "E",
      };
    }

    if (plan.action === "get_product") {
      const id = typeof plan.arguments?.id === "string" ? plan.arguments.id : "";
      if (!id) return fallback(conversationId, state.flowState);
      const prod = await getProduct(id);
      logMCPExecuted(conversationId, "get_product");
      setFlowState(conversationId, "E");
      tags.push("productos explorados");
      return {
        reply: formatProductDetail(prod),
        tags,
        conversationId,
        flowState: "E",
      };
    }

    if (plan.action === "create_cart") {
      const cart = await createCart();
      logMCPExecuted(conversationId, "create_cart");
      setCartId(conversationId, cart.id);
      setCartItemCount(conversationId, cart.items?.length ?? 0);
      setFlowState(conversationId, "C");
      tags.push("carrito creado");
      return {
        reply: "Listo, ya tenés un carrito. ¿Qué producto querés agregar?",
        tags,
        conversationId,
        flowState: "C",
      };
    }

    if (plan.action === "add_item_to_cart") {
      const productId = typeof plan.arguments?.productId === "string" ? plan.arguments.productId : "";
      const quantity = typeof plan.arguments?.quantity === "number" ? plan.arguments.quantity : 1;
      if (!productId || quantity < 1) return fallback(conversationId, state.flowState);

      let cart: Cart;
      if (!state.cartId) {
        cart = await createCart();
        logMCPExecuted(conversationId, "create_cart");
        setCartId(conversationId, cart.id);
      } else {
        cart = await getCart();
      }
      cart = await addItemToCart(productId, quantity);
      logMCPExecuted(conversationId, "add_item_to_cart");
      setCartItemCount(conversationId, cart.items?.length ?? 0);
      setFlowState(conversationId, "C");
      tags.push("carrito editado");
      const productName = await resolveProductName(productId);
      return {
        reply: `Listo, ${productName} agregado al carrito. ${formatCartSummary(cart)}`,
        tags,
        conversationId,
        flowState: "C",
      };
    }

    if (plan.action === "update_cart_item") {
      const productId = typeof plan.arguments?.productId === "string" ? plan.arguments.productId : "";
      const quantity = typeof plan.arguments?.quantity === "number" ? plan.arguments.quantity : 0;
      if (!productId) return fallback(conversationId, state.flowState);

      let cart: Cart;
      if (!state.cartId) {
        cart = await createCart();
        logMCPExecuted(conversationId, "create_cart");
        setCartId(conversationId, cart.id);
      } else {
        cart = await getCart();
      }
      cart = await updateCartItem(productId, quantity);
      logMCPExecuted(conversationId, "update_cart_item");
      setCartItemCount(conversationId, cart.items?.length ?? 0);
      setFlowState(conversationId, "C");
      tags.push("carrito editado");
      const productName = await resolveProductName(productId);
      const action = quantity === 0 ? "quitado" : "actualizado";
      return {
        reply: `Listo, ${productName} ${action} en tu carrito. ${formatCartSummary(cart)}`,
        tags,
        conversationId,
        flowState: "C",
      };
    }

    if (plan.action === "get_cart") {
      let cart: Cart;
      if (!state.cartId) {
        cart = await createCart();
        logMCPExecuted(conversationId, "create_cart");
        setCartId(conversationId, cart.id);
      } else {
        cart = await getCart();
      }
      logMCPExecuted(conversationId, "get_cart");
      setCartItemCount(conversationId, cart.items?.length ?? 0);
      setFlowState(conversationId, "C");
      tags.push("carrito editado");
      return {
        reply: formatCartSummary(cart),
        tags,
        conversationId,
        flowState: "C",
      };
    }

    return fallback(conversationId, state.flowState);
  } catch (err) {
    logError(conversationId, "orchestrate_error", { reason: String(err) });
    const friendly = messageForMCPError(err);
    return {
      reply: friendly,
      tags: [],
      conversationId,
      flowState: state.flowState,
    };
  }
}

function fallback(conversationId: string, currentFlowState: FlowState): OrchestratorResult {
  setFlowState(conversationId, "F");
  return {
    reply: FALLBACK_REPLY,
    tags: [],
    conversationId,
    flowState: "F",
  };
}

function intentLabel(intent: string): string {
  const labels: Record<string, string> = {
    explorar_productos: "explorar productos",
    crear_carrito: "crear carrito",
    editar_carrito: "gestionar carrito",
    derivar_humano: "derivar a humano",
    otra: "otra",
  };
  return labels[intent] ?? intent;
}

function buildHandoffSummary(state: {
  lastIntent: string | null;
  cartId: string | null;
  cartItemCount?: number | null;
}): string {
  const parts: string[] = ["[Resumen para el operador]"];
  parts.push(`Última intención: ${state.lastIntent ?? "no detectada"}.`);
  parts.push(state.cartId !== null ? "Tiene carrito." : "Sin carrito.");
  if (state.cartId !== null && state.cartItemCount != null) {
    parts.push(`Cantidad de ítems en el carrito: ${state.cartItemCount}.`);
  }
  return parts.join(" ");
}

function formatProductList(items: ProductItem[]): string {
  if (items.length === 0) return "No hay productos.";
  const lines = items.slice(0, 15).map((p) => `• ${p.name} (${p.id}): $${p.price}`);
  const more = items.length > 15 ? `\n… y ${items.length - 15} más.` : "";
  return `Productos:\n${lines.join("\n")}${more}\n\nPodés decirme un id (ej. ${items[0]?.id}) para ver el detalle o agregarlo al carrito.`;
}

function formatProductDetail(p: ProductItem): string {
  const desc = p.description ? `\n${p.description}` : "";
  return `${p.name} (${p.id}): $${p.price}${desc}\n\n¿Querés agregarlo al carrito? Decime "agregar ${p.id}" y la cantidad.`;
}

function formatCartSummary(cart: Cart): string {
  if (!cart.items || cart.items.length === 0) return "Tu carrito está vacío.";
  const lines = cart.items.map((i) => `• ${i.productId}: ${i.quantity}`);
  return `Tu carrito:\n${lines.join("\n")}`;
}

async function resolveProductName(productId: string): Promise<string> {
  try {
    const p = await getProduct(productId);
    return p.name || productId;
  } catch {
    return productId;
  }
}

function messageForMCPError(err: unknown): string {
  if (err instanceof MCPClientError) {
    if (err.statusCode === 404) return "No encontré ese producto o ítem. ¿Revisamos el listado?";
    if (err.statusCode === 409) return "No hay suficiente stock. ¿Querés otra cantidad o otro producto?";
    if (err.statusCode >= 400 && err.statusCode < 500) {
      return "No pude completar esa acción. ¿Probamos de nuevo o te paso con un operador?";
    }
  }
  return "Ocurrió un error. ¿Querés que te derive con un operador?";
}
