import type { Plan, PlannerContext } from "./planner-types";
import { validatePlan } from "./planner-types";
import type { Planner } from "./llm-planner";
import { classifyIntent, extractEntities } from "./intent";

export const mockPlanner: Planner = {
  async plan(messageContent: string, context: PlannerContext): Promise<Plan | null> {
    const text = (messageContent || "").trim();
    if (!text) return null;

    const intent = classifyIntent(text, { hasCart: context.hasCart });
    const entities = extractEntities(text, intent);

    if (intent === "derivar_humano") {
      return validatePlan({ action: "handoff", arguments: {} });
    }
    if (intent === "crear_carrito") {
      return validatePlan({ action: "create_cart", arguments: {} });
    }
    if (intent === "explorar_productos") {
      const idLike = entities.productId && /^p\d+$/i.test(entities.productId);
      if (idLike) {
        return validatePlan({ action: "get_product", arguments: { id: entities.productId! } });
      }
      return validatePlan({
        action: "list_products",
        arguments: entities.searchQuery ? { q: entities.searchQuery } : {},
      });
    }
    if (intent === "editar_carrito") {
      if (entities.productId) {
        const qty = entities.quantity ?? 1;
        if (qty <= 0) {
          return validatePlan({
            action: "update_cart_item",
            arguments: { productId: entities.productId, quantity: 0 },
          });
        }
        return validatePlan({
          action: "add_item_to_cart",
          arguments: { productId: entities.productId, quantity: qty },
        });
      }
      return validatePlan({ action: "get_cart", arguments: {} });
    }

    return null;
  },
};
