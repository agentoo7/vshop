export interface CartItem {
  id: number;
  name: string;
  sale_price: number;
  cost_price: number;
  unit: string;
  quantity: number;
  image_url?: string;
}

export function getCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem("vshop_cart") || "[]");
  } catch { return []; }
}

export function saveCart(cart: CartItem[]) {
  localStorage.setItem("vshop_cart", JSON.stringify(cart));
  window.dispatchEvent(new Event("cart-updated"));
}

export function addToCart(product: Omit<CartItem, "quantity">, qty = 1) {
  const cart = getCart();
  const existing = cart.find((c) => c.id === product.id);
  if (existing) {
    existing.quantity += qty;
  } else {
    cart.push({ ...product, quantity: qty });
  }
  saveCart(cart);
  return cart;
}

export function clearCart() {
  localStorage.removeItem("vshop_cart");
  window.dispatchEvent(new Event("cart-updated"));
}

export function cartTotal(cart: CartItem[]) {
  return cart.reduce((sum, c) => sum + c.sale_price * c.quantity, 0);
}
