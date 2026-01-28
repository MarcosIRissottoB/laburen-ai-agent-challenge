import type { ConversationState } from "./state";
import type { PlannerContext } from "./planner-types";

/**
 * Construye el contexto normalizado que recibe el planner.
 * El planner debe recibir SOLO este contexto (hasCart, flowState, lastIntent), no el estado crudo.
 */
export function buildPlannerContext(state: ConversationState): PlannerContext {
  return {
    hasCart: state.cartId !== null,
    flowState: state.flowState,
    lastIntent: state.lastIntent ?? undefined,
  };
}
