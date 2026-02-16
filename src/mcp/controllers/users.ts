import { Router } from "express";
import { listUsers } from "../services/user";

export const userRoutes = Router();

/**
 * GET /mcp/users
 * Returns mock users (no DB, no auth).
 */
userRoutes.get("/", (_req, res) => {
  res.json({
    items: listUsers(),
  });
});
