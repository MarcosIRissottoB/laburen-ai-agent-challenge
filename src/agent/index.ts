import express, { type Request, type Response } from "express";
import { isDuplicate } from "./dedupe";
import { getState, isTerminalFlowState } from "./state";
import { handleChatwootWebhook } from "./webhook";
import { orchestrate } from "./orchestrator";

const app = express();
app.use(express.json());

app.post("/webhook/chatwoot", handleChatwootWebhook);

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "agent" });
});

app.post("/sim/message", async (req: Request, res: Response) => {
  const body = req.body as { conversationId?: string; content?: string };
  const conversationId = typeof body?.conversationId === "string" ? body.conversationId.trim() : "";
  const content = typeof body?.content === "string" ? body.content : "";
  if (!conversationId || content.length === 0) {
    res.status(400).json({ error: "conversationId and content (non-empty) required" });
    return;
  }
  if (isDuplicate(conversationId, content)) {
    res.status(200).json({ ok: true, duplicate: true });
    return;
  }
  // H/F bloquean orquestación: no planner, no MCP (diagrama: terminal = sin vuelta atrás).
  const state = getState(conversationId);
  if (state && isTerminalFlowState(state.flowState)) {
    res.status(200).json({ ok: true });
    return;
  }
  try {
    const result = await orchestrate(conversationId, content);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: "orchestrate failed" });
  }
});

const PORT = Number(process.env.AGENT_PORT || process.env.PORT || 3000);
app.listen(PORT, () => {
  console.log(`Agent listening on port ${PORT}`);
});
