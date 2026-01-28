const DEFAULT_BASE_URL = "http://localhost:5000";

function baseUrl(): string {
  return (process.env.MCP_BASE_URL || process.env.AGENT_MCP_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, "");
}

export type ProductItem = {
  id: string;
  name: string;
  description?: string;
  price: number;
  stock?: number;
};

export type CartItem = {
  productId: string;
  quantity: number;
};

export type Cart = {
  id: string;
  items: CartItem[];
};

export type ListProductsResponse = { items: ProductItem[] };

export class MCPClientError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public body?: unknown
  ) {
    super(message);
    this.name = "MCPClientError";
  }
}

async function request<T>(
  method: string,
  path: string,
  body?: unknown
): Promise<T> {
  const url = `${baseUrl()}${path}`;
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = text;
  }
  if (!res.ok) {
    const message =
      typeof data === "object" && data !== null && "error" in data
        ? String((data as { error: unknown }).error)
        : res.statusText || `HTTP ${res.status}`;
    throw new MCPClientError(message, res.status, data);
  }
  return data as T;
}

export async function listProducts(q?: string): Promise<ListProductsResponse> {
  const query = q?.trim() ? `?q=${encodeURIComponent(q)}` : "";
  return request<ListProductsResponse>("GET", `/mcp/products${query}`);
}

export async function getProduct(id: string): Promise<ProductItem> {
  return request<ProductItem>("GET", `/mcp/products/${encodeURIComponent(id)}`);
}

export async function createCart(): Promise<Cart> {
  return request<Cart>("POST", "/mcp/cart", {});
}

export async function addItemToCart(
  productId: string,
  quantity: number
): Promise<Cart> {
  return request<Cart>("POST", "/mcp/cart/items", { productId, quantity });
}

export async function updateCartItem(
  productId: string,
  quantity: number
): Promise<Cart> {
  return request<Cart>("PUT", `/mcp/cart/items/${encodeURIComponent(productId)}`, {
    quantity,
  });
}

export async function getCart(): Promise<Cart> {
  return request<Cart>("GET", "/mcp/cart");
}

export async function handoff(): Promise<{ status: string }> {
  return request<{ status: string }>("POST", "/mcp/handoff", {});
}
