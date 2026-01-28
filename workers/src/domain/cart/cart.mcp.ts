import { z } from "zod";
import { createCart, addItem, updateItem, getCart } from "./cart";
import { parseArgs } from "../../lib/parseArgs";
import type { WorkerEnv } from "../../types";

/* =====================
   Schemas
===================== */

const addItemToCartSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive(),
});

const updateCartItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(0),
});

/* =====================
   MCP Handlers (add_item_to_cart requiere env para decreaseStock en D1)
===================== */

export const cartHandlers = {
  create_cart: async () => {
    return createCart();
  },

  add_item_to_cart: async (args: unknown, env?: WorkerEnv) => {
    if (!env?.LABUREN_D1) throw new Error("LABUREN_D1 binding required");
    const { productId, quantity } = parseArgs(addItemToCartSchema, args);
    return addItem(productId, quantity, env.LABUREN_D1);
  },

  update_cart_item: async (args: unknown) => {
    const { productId, quantity } = parseArgs(updateCartItemSchema, args);
    return updateItem(productId, quantity);
  },

  get_cart: async () => {
    return getCart();
  },
};
