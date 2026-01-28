import { Router } from "express";
import { getProductById, listProducts } from "../services/product";

export const productRoutes = Router();

/**
 * GET /mcp/products
 * Optional query param: ?q=
 */
productRoutes.get("/", (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q : undefined;

  res.json({
    items: listProducts(q),
  });
});

/**
 * GET /mcp/products/:id
 */
productRoutes.get("/:id", (req, res, next) => {
  try {
    const product = getProductById(req.params.id);
    res.json(product);
  } catch (err) {
    next(err);
  }
});
