import type { D1Database } from "@cloudflare/workers-types";
import { decreaseStock } from "../products/products";

type CartItem = {
  productId: string;
  quantity: number;
};

type Cart = {
  id: string;
  items: CartItem[];
};

let activeCart: Cart | null = null;

export function createCart(): Cart {
  activeCart = {
    id: "cart_1",
    items: [],
  };

  return activeCart;
}

export function getCart(): Cart {
  if (!activeCart) {
    throw {
      code: "NOT_FOUND",
      message: "No hay carrito activo",
    };
  }

  return activeCart;
}

/** addItem usa db para decreaseStock en D1 (productos en DB; carrito en memoria). */
export async function addItem(
  productId: string,
  quantity: number,
  db: D1Database
): Promise<Cart> {
  if (!activeCart) {
    throw {
      code: "NOT_FOUND",
      message: "No hay carrito activo",
    };
  }

  if (quantity <= 0) {
    throw {
      code: "INVALID_REQUEST",
      message: "Cantidad inválida",
    };
  }

  await decreaseStock(db, productId, quantity);

  const existing = activeCart.items.find(
    (item) => item.productId === productId,
  );

  if (existing) {
    existing.quantity += quantity;
  } else {
    activeCart.items.push({ productId, quantity });
  }

  return activeCart;
}

export type { Cart };

export function updateItem(productId: string, quantity: number): Cart {
  if (!activeCart) {
    throw {
      code: "NOT_FOUND",
      message: "No hay carrito activo",
    };
  }

  const itemIndex = activeCart.items.findIndex(
    (item) => item.productId === productId,
  );

  if (itemIndex === -1) {
    throw {
      code: "NOT_FOUND",
      message: "Ítem inexistente en el carrito",
    };
  }

  if (quantity === 0) {
    activeCart.items.splice(itemIndex, 1);
    return activeCart;
  }

  if (quantity < 0) {
    throw {
      code: "INVALID_REQUEST",
      message: "Cantidad inválida",
    };
  }

  activeCart.items[itemIndex].quantity = quantity;
  return activeCart;
}
