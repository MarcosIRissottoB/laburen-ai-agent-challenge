import type { D1Database } from "@cloudflare/workers-types";

export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
};

/** list_products: lee desde D1. Misma forma de respuesta que el contrato MCP (items[]). */
export async function listProducts(
  db: D1Database,
  q?: string
): Promise<{ items: Product[] }> {
  let stmt = db.prepare(
    "SELECT id, name, description, price, stock FROM products"
  );
  if (q?.trim()) {
    const term = `%${q.trim().toLowerCase()}%`;
    stmt = db.prepare(
      "SELECT id, name, description, price, stock FROM products WHERE lower(name) LIKE ? OR lower(description) LIKE ?"
    ).bind(term, term);
  }
  const { results } = await stmt.all<{
    id: string;
    name: string;
    description: string | null;
    price: number;
    stock: number;
  }>();
  const items: Product[] = (results || []).map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description ?? "",
    price: r.price,
    stock: r.stock,
  }));
  return { items };
}

/** get_product: lee desde D1. NOT_FOUND si no existe. */
export async function getProduct(db: D1Database, id: string): Promise<Product> {
  const row = await db
    .prepare(
      "SELECT id, name, description, price, stock FROM products WHERE id = ?"
    )
    .bind(id)
    .first<{
      id: string;
      name: string;
      description: string | null;
      price: number;
      stock: number;
    }>();

  if (!row) {
    throw {
      code: "NOT_FOUND",
      message: "Producto inexistente",
    };
  }

  return {
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    price: row.price,
    stock: row.stock,
  };
}

/** decreaseStock: actualiza stock en D1. OUT_OF_STOCK si no alcanza. */
export async function decreaseStock(
  db: D1Database,
  id: string,
  quantity: number
): Promise<void> {
  const row = await db
    .prepare("SELECT stock FROM products WHERE id = ?")
    .bind(id)
    .first<{ stock: number }>();

  if (!row) {
    throw {
      code: "NOT_FOUND",
      message: "Producto inexistente",
    };
  }

  if (row.stock < quantity) {
    throw {
      code: "OUT_OF_STOCK",
      message: "Stock insuficiente",
    };
  }

  await db
    .prepare("UPDATE products SET stock = stock - ? WHERE id = ?")
    .bind(quantity, id)
    .run();
}
