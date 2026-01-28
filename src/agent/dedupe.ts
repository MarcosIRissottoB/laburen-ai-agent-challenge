/**
 * Deduplicación in-memory de mensajes por conversationId + content.
 * TTL 45 segundos. No usa base de datos.
 */

const TTL_MS = 45_000;

type Entry = { expiresAt: number };

const seen = new Map<string, Entry>();

function key(conversationId: string, content: string): string {
  return `${conversationId}\0${content}`;
}

function prune(): void {
  const now = Date.now();
  for (const [k, v] of seen.entries()) {
    if (v.expiresAt <= now) seen.delete(k);
  }
}

/**
 * Indica si el mensaje ya fue procesado recientemente (duplicado).
 * Si es duplicado, retorna true y no registra. Si es nuevo, registra y retorna false.
 */
export function isDuplicate(conversationId: string, content: string): boolean {
  const k = key(conversationId, content);
  const now = Date.now();
  prune();

  const existing = seen.get(k);
  if (existing && existing.expiresAt > now) {
    return true;
  }

  seen.set(k, { expiresAt: now + TTL_MS });
  return false;
}
