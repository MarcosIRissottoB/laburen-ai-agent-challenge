import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import { productRoutes } from "./controllers/products";
import { cartRoutes } from "./controllers/carts";
import { userRoutes } from "./controllers/users";
import { handoffRoutes } from "./controllers/handoff";

const app = express();
app.use(cors());
app.use(express.json());

app.use("/mcp/products", productRoutes);
app.use("/mcp/cart", cartRoutes);
app.use("/mcp/users", userRoutes);
app.use("/mcp", handoffRoutes);

app.get("/mcp/health", (req: Request, res: Response) => {
  res.json({ status: "ok", message: "MCP is running" });
});

const PORT = process.env.MCP_PORT || 5000;
app.listen(PORT, () => console.log(`MCP listening on port ${PORT}`));

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);

  if (err instanceof Error) {
    return res.status(400).json({ error: err.message });
  }
  res.status(500).json({ error: "Internal server error" });
});
