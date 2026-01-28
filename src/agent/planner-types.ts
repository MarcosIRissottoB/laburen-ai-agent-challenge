import { z } from "zod";

export const ALLOWED_ACTIONS = [
  "list_products",
  "get_product",
  "create_cart",
  "add_item_to_cart",
  "update_cart_item",
  "get_cart",
  "handoff",
  "respond",
] as const;

export type AllowedAction = (typeof ALLOWED_ACTIONS)[number];

export type Plan = {
  action: AllowedAction;
  arguments: Record<string, unknown>;
};

export type PlannerContext = {
  hasCart: boolean;
  flowState: string;
  lastIntent?: string | null;
};

const listProductsArgs = z.object({ q: z.string().optional() });
const getProductArgs = z.object({ id: z.string().min(1) });
const createCartArgs = z.object({});
const addItemToCartArgs = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive(),
});
const updateCartItemArgs = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(0),
});
const getCartArgs = z.object({});
const handoffArgs = z.object({});
const respondArgs = z.object({ message: z.string().min(1) });

const actionSchemas: Record<AllowedAction, z.ZodType<Record<string, unknown>>> = {
  list_products: listProductsArgs,
  get_product: getProductArgs,
  create_cart: createCartArgs,
  add_item_to_cart: addItemToCartArgs,
  update_cart_item: updateCartItemArgs,
  get_cart: getCartArgs,
  handoff: handoffArgs,
  respond: respondArgs,
};

const planShape = z.object({
  action: z.enum([...ALLOWED_ACTIONS]),
  arguments: z.record(z.unknown()).optional(),
});

export function validatePlan(raw: unknown): Plan | null {
  const parsed = planShape.safeParse(raw);
  if (!parsed.success) return null;
  const { action, arguments: args } = parsed.data;
  const schema = actionSchemas[action];
  const argsResult = schema.safeParse(args ?? {});
  if (!argsResult.success) return null;
  return { action, arguments: argsResult.data as Record<string, unknown> };
}
