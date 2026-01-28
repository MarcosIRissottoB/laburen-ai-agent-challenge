import { env, createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { describe, it, expect, beforeAll } from "vitest";
import worker from "../src/index";

const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

function mcpRequest(functionName: string, args: Record<string, unknown> = {}) {
  return new IncomingRequest("http://mcp.test/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ function: functionName, arguments: args }),
  });
}

describe("MCP Worker", () => {
  beforeAll(async () => {
    const db = (env as { LABUREN_D1?: { prepare: (s: string) => { run: () => Promise<unknown> } } }).LABUREN_D1;
    if (db) {
      await db.prepare(
        "CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT, price REAL NOT NULL, stock INTEGER NOT NULL)"
      ).run();
    }
  });

  it("list_products con DB vacía devuelve items vacío", async () => {
    const request = mcpRequest("list_products", {});
    const ctx = createExecutionContext();
    const response = await worker.fetch(request, env);
    await waitOnExecutionContext(ctx);

    expect(response.status).toBe(200);
    const data = (await response.json()) as { result?: { items?: unknown[] } };
    expect(data.result).toBeDefined();
    expect(Array.isArray(data.result?.items)).toBe(true);
    expect(data.result?.items ?? []).toHaveLength(0);
  });

  it("get_product con id inexistente devuelve error", async () => {
    const request = mcpRequest("get_product", { id: "noexiste" });
    const ctx = createExecutionContext();
    const response = await worker.fetch(request, env);
    await waitOnExecutionContext(ctx);

    expect(response.status).toBe(200);
    const data = (await response.json()) as { error?: { code?: string } };
    expect(data.error?.code).toBe("NOT_FOUND");
  });

  describe("con productos en D1", () => {
    beforeAll(async () => {
      // env viene del pool workers (wrangler.toml con LABUREN_D1)
      const db = (env as { LABUREN_D1?: { prepare: (s: string) => { bind: (...a: unknown[]) => { run: () => Promise<unknown> }; run: () => Promise<unknown> } } }).LABUREN_D1;
      if (!db) return;
      await db
        .prepare(
          "CREATE TABLE IF NOT EXISTS products (id TEXT PRIMARY KEY, name TEXT NOT NULL, description TEXT, price REAL NOT NULL, stock INTEGER NOT NULL)"
        )
        .run();
      await db
        .prepare(
          "INSERT OR REPLACE INTO products (id, name, description, price, stock) VALUES (?, ?, ?, ?, ?)"
        )
        .bind("p1", "Producto Test", "Desc test", 99, 10)
        .run();
    });

    it("list_products devuelve items desde D1", async () => {
      const request = mcpRequest("list_products", {});
      const ctx = createExecutionContext();
      const response = await worker.fetch(request, env);
      await waitOnExecutionContext(ctx);

      expect(response.status).toBe(200);
      const data = (await response.json()) as { result?: { items?: { id: string }[] } };
      expect(data.result?.items).toBeDefined();
      expect(data.result!.items!.length).toBeGreaterThanOrEqual(1);
      const p = data.result!.items!.find((i) => i.id === "p1");
      expect(p).toBeDefined();
    });

    it("get_product devuelve producto desde D1", async () => {
      const request = mcpRequest("get_product", { id: "p1" });
      const ctx = createExecutionContext();
      const response = await worker.fetch(request, env);
      await waitOnExecutionContext(ctx);

      expect(response.status).toBe(200);
      const data = (await response.json()) as { result?: { id: string; name: string } };
      expect(data.result?.id).toBe("p1");
      expect(data.result?.name).toBe("Producto Test");
    });
  });
});
