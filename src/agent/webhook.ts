import type { Request, Response } from "express";
import { isDuplicate } from "./dedupe";
import { getState, isTerminalFlowState } from "./state";
import { orchestrate } from "./orchestrator";
import { sendMessage, addLabels, toggleStatus } from "./chatwoot-client";

export type ChatwootWebhookPayload = {
  event?: string;
  content?: string;
  message_type?: string;
  conversation?: { id?: number; display_id?: number };
  conversation_id?: number;
  message?: { content?: string };
};

export function parseWebhookPayload(body: unknown): {
  conversationId: string;
  content: string;
  isIncoming: boolean;
} | null {
  if (!body || typeof body !== "object") return null;
  const p = body as ChatwootWebhookPayload;
  const convId = p.conversation?.id ?? p.conversation?.display_id ?? p.conversation_id;
  if (convId === undefined || convId === null) return null;
  const content = p.content ?? p.message?.content ?? "";
  const isIncoming = (p.message_type || "").toLowerCase() === "incoming";
  return {
    conversationId: String(convId),
    content: typeof content === "string" ? content : "",
    isIncoming,
  };
}

export async function handleChatwootWebhook(
  req: Request,
  res: Response
): Promise<void> {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const parsed = parseWebhookPayload(req.body);
  if (!parsed) {
    res.status(400).json({ error: "Invalid payload: missing conversation_id or content" });
    return;
  }

  if (!parsed.isIncoming) {
    res.status(200).json({ ok: true, skipped: "outgoing" });
    return;
  }

  const { conversationId, content } = parsed;
  if (isDuplicate(conversationId, content)) {
    res.status(200).json({ ok: true });
    return;
  }
  // H/F bloquean orquestación: no planner, no MCP, no side-effects (diagrama: terminal = sin vuelta atrás).
  const state = getState(conversationId);
  if (state && isTerminalFlowState(state.flowState)) {
    res.status(200).json({ ok: true });
    return;
  }

  res.status(200).json({ ok: true });

  try {
    const result = await orchestrate(conversationId, content);

    if (result.handoffSummary) {
      try {
        await sendMessage(conversationId, result.handoffSummary);
      } catch (e) {
        console.error("Chatwoot sendMessage (handoffSummary) error:", e);
      }
    }
    try {
      await sendMessage(conversationId, result.reply);
    } catch (e) {
      console.error("Chatwoot sendMessage error:", e);
    }

    if (result.tags.length > 0) {
      try {
        await addLabels(conversationId, result.tags);
      } catch (e) {
        console.error("Chatwoot addLabels error:", e);
      }
    }

    if (result.flowState === "H") {
      try {
        await toggleStatus(conversationId, "open");
      } catch (e) {
        console.error("Chatwoot toggleStatus error:", e);
      }
    }
  } catch (e) {
    console.error("Orchestrate error:", e);
  }
}
