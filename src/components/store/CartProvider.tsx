"use client";

import * as React from "react";
import type { CartItem } from "@/types/database";

const CART_STORAGE_KEY = "storefront_cart_v1";
const CART_CHANGE_EVENT = "storefront_cart_changed";
const EMPTY_CART: CartItem[] = [];

let cachedRaw: string | null = null;
let cachedParsed: CartItem[] = EMPTY_CART;

function readCartSnapshot(): CartItem[] {
  if (typeof window === "undefined") return EMPTY_CART;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_CART;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw);
    cachedParsed = Array.isArray(parsed) ? parsed : EMPTY_CART;
    return cachedParsed;
  } catch {
    return EMPTY_CART;
  }
}

function writeCartSnapshot(next: CartItem[]) {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(next);
    cachedRaw = serialized;
    cachedParsed = next;
    window.localStorage.setItem(CART_STORAGE_KEY, serialized);
    window.dispatchEvent(new Event(CART_CHANGE_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

function subscribeToCart(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === CART_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CART_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CART_CHANGE_EVENT, callback);
  };
}

function subscribeHydration(): () => void {
  return () => {};
}

interface CartContextValue {
  items: CartItem[];
  hydrated: boolean;
  itemCount: number;
  subtotal: number;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => {
    ok: boolean;
    message?: string;
  };
  updateQuantity: (
    productId: string,
    quantity: number
  ) => { ok: boolean; message?: string };
  removeItem: (productId: string) => void;
  clearCart: () => void;
  syncItemStock: (productId: string, latestStock: number) => void;
}

const CartContext = React.createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = React.useSyncExternalStore(
    subscribeToCart,
    readCartSnapshot,
    () => EMPTY_CART
  );
  const hydrated = React.useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false
  );

  const addItem = React.useCallback(
    (incoming: Omit<CartItem, "quantity">, quantity = 1) => {
      if (incoming.maxStock <= 0) {
        return { ok: false, message: "This item is currently out of stock." };
      }

      const current = readCartSnapshot();
      const existing = current.find((i) => i.productId === incoming.productId);
      const currentQty = existing?.quantity ?? 0;
      const desiredQty = currentQty + quantity;

      if (desiredQty > incoming.maxStock) {
        return {
          ok: false,
          message: `Only ${incoming.maxStock} unit${
            incoming.maxStock === 1 ? "" : "s"
          } available in stock.`,
        };
      }

      const next = existing
        ? current.map((i) =>
            i.productId === incoming.productId
              ? { ...incoming, quantity: Math.min(desiredQty, incoming.maxStock) }
              : i
          )
        : [
            ...current,
            { ...incoming, quantity: Math.min(quantity, incoming.maxStock) },
          ];

      writeCartSnapshot(next);
      return { ok: true };
    },
    []
  );

  const updateQuantity = React.useCallback(
    (productId: string, quantity: number) => {
      const current = readCartSnapshot();
      if (quantity <= 0) {
        writeCartSnapshot(current.filter((i) => i.productId !== productId));
        return { ok: true };
      }

      const target = current.find((i) => i.productId === productId);
      if (!target) return { ok: false, message: "Item not found in cart." };

      if (quantity > target.maxStock) {
        return {
          ok: false,
          message: `Maximum available stock is ${target.maxStock}.`,
        };
      }

      writeCartSnapshot(
        current.map((i) =>
          i.productId === productId ? { ...i, quantity } : i
        )
      );
      return { ok: true };
    },
    []
  );

  const removeItem = React.useCallback((productId: string) => {
    const current = readCartSnapshot();
    writeCartSnapshot(current.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = React.useCallback(() => {
    writeCartSnapshot([]);
  }, []);

  const syncItemStock = React.useCallback(
    (productId: string, latestStock: number) => {
      const current = readCartSnapshot();
      const next = current
        .map((item) => {
          if (item.productId !== productId) return item;
          if (latestStock <= 0) return null;
          return {
            ...item,
            maxStock: latestStock,
            quantity: Math.min(item.quantity, latestStock),
          };
        })
        .filter((item): item is CartItem => item !== null);
      writeCartSnapshot(next);
    },
    []
  );

  const itemCount = React.useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const subtotal = React.useMemo(
    () =>
      items.reduce(
        (sum, i) => sum + (i.salePrice ?? i.price) * i.quantity,
        0
      ),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        hydrated,
        itemCount,
        subtotal,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        syncItemStock,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = React.useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
