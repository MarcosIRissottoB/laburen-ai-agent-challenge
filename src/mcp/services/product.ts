export type Product = {
  id: string;
  name: string;
  price: number;
};

const products: Product[] = [
  { id: "p1", name: "Zapatillas negras", price: 120000 },
  { id: "p2", name: "Zapatillas blancas", price: 110000 },
];

/**
 * Lists products, optionally filtered by query.
 */
export function listProducts(query?: string): Product[] {
  if (!query) return products;

  return products.filter((p) =>
    p.name.toLowerCase().includes(query.toLowerCase()),
  );
}

/**
 * Returns a product by id.
 * Throws if not found.
 */
export function getProductById(id: string): Product {
  const product = products.find((p) => p.id === id);

  if (!product) {
    throw new Error("Product not found");
  }

  return product;
}
