import { z } from "zod";

export const MCPEnvelopeSchema = z.object({
  function: z.enum([
    "list_products",
    "get_product",
    "create_cart",
    "add_item_to_cart",
    "update_cart_item",
    "get_cart",
    "handoff",
  ]),
  arguments: z.record(z.any()).optional(),
});
