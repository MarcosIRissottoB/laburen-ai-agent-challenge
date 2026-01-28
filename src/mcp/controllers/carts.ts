import { Router } from "express";
import { z } from "zod";
import {
  createCart,
  getCart,
  addItemToCart,
  updateCartItem,
} from "../services/cart";

export const cartRoutes = Router();

const addItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive(),
});

const updateItemSchema = z.object({
  quantity: z.number().int().min(0),
});

/**
 * POST /mcp/cart
 * Creates (or resets) the active cart.
 */
cartRoutes.post("/", (req, res) => {
  const cart = createCart();
  res.status(201).json(cart);
});

/**
 * POST /mcp/cart/items
 * Body:
 *  - productId: string
 *  - quantity: number
 * Adds an item to the cart.
 */
cartRoutes.post("/items", (req, res, next) => {
  const result = addItemSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: "Invalid payload",
      details: result.error.flatten(),
    });
  }

  try {
    const { productId, quantity } = result.data;
    const cart = addItemToCart(productId, quantity);
    res.json(cart);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /mcp/cart
 * Returns the current active cart.
 */
cartRoutes.get("/", (req, res) => {
  const cart = getCart();
  res.json(cart);
});

/**
 * PUT /mcp/cart/items/:productId
 * Updates quantity of an existing item.
 */
cartRoutes.put("/items/:productId", (req, res, next) => {
  const result = updateItemSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      error: "Invalid payload",
      details: result.error.flatten(),
    });
  }

  try {
    const cart = updateCartItem(req.params.productId, result.data.quantity);
    res.json(cart);
  } catch (err) {
    next(err);
  }
});
