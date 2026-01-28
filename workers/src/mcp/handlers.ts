import { productHandlers } from "../domain/products/products.mcp";
import { cartHandlers } from "../domain/cart/cart.mcp";
import type { WorkerEnv } from "../types";

type MCPHandler = (
  args?: Record<string, unknown>,
  env?: WorkerEnv
) => Promise<unknown>;

export const handlers: Record<string, MCPHandler> = {
  ...productHandlers,
  ...cartHandlers,

  handoff: async () => ({
    status: "handoff_requested",
  }),
};
