import { z } from "zod";
import { listProducts, getProduct } from "./products";
import { parseArgs } from "../../lib/parseArgs";
import type { WorkerEnv } from "../../types";

/* =====================
   Schemas
===================== */

const listProductsSchema = z.object({
  q: z.string().optional(),
});

const getProductSchema = z.object({
  id: z.string().min(1),
});

/* =====================
   MCP Handlers (reciben env para D1)
===================== */

export const productHandlers = {
  list_products: async (args?: unknown, env?: WorkerEnv) => {
    if (!env?.LABUREN_D1) throw new Error("LABUREN_D1 binding required");
    const { q } = parseArgs(listProductsSchema, args ?? {});
    return listProducts(env.LABUREN_D1, q);
  },

  get_product: async (args: unknown, env?: WorkerEnv) => {
    if (!env?.LABUREN_D1) throw new Error("LABUREN_D1 binding required");
    const { id } = parseArgs(getProductSchema, args);
    return getProduct(env.LABUREN_D1, id);
  },
};
