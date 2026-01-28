function config(): { baseUrl: string; token: string; accountId: string } {
  const baseUrl = (process.env.CHATWOOT_URL || process.env.AGENT_CHATWOOT_URL || "").replace(/\/$/, "");
  const token = process.env.CHATWOOT_TOKEN || process.env.AGENT_CHATWOOT_TOKEN || "";
  const accountId = process.env.CHATWOOT_ACCOUNT_ID || process.env.AGENT_CHATWOOT_ACCOUNT_ID || "1";
  return { baseUrl, token, accountId };
}

export async function sendMessage(
  conversationId: string,
  content: string
): Promise<void> {
  const { baseUrl, token, accountId } = config();
  if (!baseUrl || !token) return;

  const url = `${baseUrl}/api/v1/accounts/${accountId}/conversations/${conversationId}/messages`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api_access_token": token,
    },
    body: JSON.stringify({ content }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Chatwoot sendMessage ${res.status}: ${t}`);
  }
}

export async function addLabels(
  conversationId: string,
  labels: string[]
): Promise<void> {
  const { baseUrl, token, accountId } = config();
  if (!baseUrl || !token || labels.length === 0) return;

  const url = `${baseUrl}/api/v1/accounts/${accountId}/conversations/${conversationId}/labels`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api_access_token": token,
    },
    body: JSON.stringify({ labels }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Chatwoot addLabels ${res.status}: ${t}`);
  }
}

export async function toggleStatus(
  conversationId: string,
  status: "open" | "resolved" | "pending"
): Promise<void> {
  const { baseUrl, token, accountId } = config();
  if (!baseUrl || !token) return;

  const url = `${baseUrl}/api/v1/accounts/${accountId}/conversations/${conversationId}/toggle_status`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api_access_token": token,
    },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Chatwoot toggleStatus ${res.status}: ${t}`);
  }
}
