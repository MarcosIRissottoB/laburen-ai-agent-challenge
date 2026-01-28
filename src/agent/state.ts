export type FlowState =
  | "S1"
  | "E"
  | "NC"
  | "C"
  | "R"
  | "H"
  | "F";

export type ConversationState = {
  conversationId: string;
  flowState: FlowState;
  cartId: string | null;
  /** Cantidad de ítems en el carrito cuando aplica (para resumen en handoff). Opcional por compatibilidad con estados ya en memoria. */
  cartItemCount?: number | null;
  lastIntent: string | null;
  lastProductsShown: string[];
  lastUpdatedAt: string;
};

const store = new Map<string, ConversationState>();

function now(): string {
  return new Date().toISOString();
}

export function getState(conversationId: string): ConversationState | null {
  return store.get(conversationId) ?? null;
}

/** H y F son terminales: no debe volver a orquestar (diagrama: F→F, H→F, sin vuelta a S1/E/C/R). */
export function isTerminalFlowState(flowState: FlowState): boolean {
  return flowState === "H" || flowState === "F";
}

export function getOrCreateState(conversationId: string): ConversationState {
  const existing = store.get(conversationId);
  if (existing) return existing;
  const initial: ConversationState = {
    conversationId,
    flowState: "S1",
    cartId: null,
    cartItemCount: null,
    lastIntent: null,
    lastProductsShown: [],
    lastUpdatedAt: now(),
  };
  store.set(conversationId, initial);
  return initial;
}

export function setState(
  conversationId: string,
  update: Partial<Omit<ConversationState, "conversationId">>
): ConversationState {
  const current = getOrCreateState(conversationId);
  const next: ConversationState = {
    ...current,
    ...update,
    conversationId,
    lastUpdatedAt: now(),
  };
  store.set(conversationId, next);
  return next;
}

export function setFlowState(
  conversationId: string,
  flowState: FlowState
): ConversationState {
  return setState(conversationId, { flowState });
}

export function setCartId(
  conversationId: string,
  cartId: string | null
): ConversationState {
  return setState(conversationId, { cartId });
}

export function setLastIntent(
  conversationId: string,
  lastIntent: string | null
): ConversationState {
  return setState(conversationId, { lastIntent });
}

export function setLastProductsShown(
  conversationId: string,
  productIds: string[]
): ConversationState {
  return setState(conversationId, { lastProductsShown: productIds });
}

export function setCartItemCount(
  conversationId: string,
  cartItemCount: number | null
): ConversationState {
  return setState(conversationId, { cartItemCount });
}
