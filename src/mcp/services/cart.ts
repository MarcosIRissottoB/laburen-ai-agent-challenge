export type CartItem = {
  productId: string;
  quantity: number;
};

export type Cart = {
  id: string;
  items: CartItem[];
};

let cart: Cart = {
  id: "cart-1",
  items: [],
};

/**
 * Creates a new empty cart and sets it as active.
 */
export function createCart(): Cart {
  cart = {
    id: "cart-1",
    items: [],
  };

  return cart;
}

/**
 * Returns the current active cart.
 */
export function getCart(): Cart {
  return cart;
}

/**
 * Adds an item to the active cart.
 * Throws domain errors if invalid.
 */
export function addItemToCart(productId: string, quantity: number): Cart {
  if (!productId) {
    throw new Error("productId is required");
  }

  if (quantity <= 0) {
    throw new Error("quantity must be greater than zero");
  }

  cart.items.push({ productId, quantity });

  return cart;
}

/**
 * Updates quantity of an existing item in the cart.
 * If quantity is 0, removes the item.
 */
export function updateCartItem(productId: string, quantity: number): Cart {
  const item = cart.items.find((i) => i.productId === productId);

  if (!item) {
    throw new Error("Item not found in cart");
  }

  if (quantity < 0) {
    throw new Error("quantity cannot be negative");
  }

  if (quantity === 0) {
    cart.items = cart.items.filter((i) => i.productId !== productId);
  } else {
    item.quantity = quantity;
  }

  return cart;
}
