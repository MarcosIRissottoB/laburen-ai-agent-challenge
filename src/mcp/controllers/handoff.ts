import { Router } from "express";

export const handoffRoutes = Router();

/**
 * POST /mcp/handoff
 * Escalates the conversation to a human operator.
 */
handoffRoutes.post("/handoff", (req, res) => {
  res.status(202).json({
    status: "handoff_requested",
  });
});
