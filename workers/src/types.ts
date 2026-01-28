import type { D1Database } from "@cloudflare/workers-types";

/** Env del Worker; incluye el binding D1 definido en wrangler.toml. */
export interface WorkerEnv {
  LABUREN_D1: D1Database;
}

export type MCPFunction =
  | "list_products"
  | "get_product"
  | "create_cart"
  | "add_item_to_cart"
  | "update_cart_item"
  | "get_cart"
  | "handoff";

export interface MCPArguments {
  list_products?: { query?: string };
  get_product?: { productId: string };
  create_cart?: { userId: string };
  add_item_to_cart?: { cartId: string; productId: string; quantity: number };
  update_cart_item?: { cartId: string; productId: string; quantity: number };
  get_cart?: { cartId: string };
  handoff?: { reason?: string };
}

export interface MCPEnvelope {
  function: MCPFunction;
  arguments?: Record<string, unknown>;
}

export type MCPResult = {
  result: unknown;
};

export type MCPError = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export type MCPResponse = MCPResult | MCPError;
