"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export interface CartItem {
  variantKey: string;
  productId: string;
  productName: string;
  color?: string;
  size?: string;
  price: number;
  imageUrl?: string;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  addToCart: (
    item: Omit<CartItem, "variantKey" | "quantity">,
    quantity?: number
  ) => Promise<void>;
  updateQuantity: (variantKey: string, quantity: number) => Promise<void>;
  removeFromCart: (variantKey: string) => Promise<void>;
  clearCartLocal: () => void;
  syncCartWithServer: () => Promise<void>;
}

const STORAGE_KEY = "virtualai_cart_v1";
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const CartContext = createContext<CartContextValue | null>(null);

// Builds a unique key per product + color + size so variants stay separate
function makeVariantKey(productId: string, color = "", size = "") {
  return `${productId}__${color.trim()}__${size.trim()}`;
}

// Reads the saved JWT token from localStorage on the client
function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token") || localStorage.getItem("authToken");
}

// Provides cart state backed by localStorage with optional MongoDB sync for signed-in users
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Loads saved cart items from localStorage when the app first mounts
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // Ignore invalid JSON in localStorage
    } finally {
      setHydrated(true);
    }
  }, []);

  // Writes updated cart items to localStorage whenever state changes
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items, hydrated]);

  // Merges localStorage cart items into MongoDB when a logged-in user is active
  const syncCartWithServer = useCallback(async () => {
    const token = getAuthToken();
    if (!token) return;

    let currentLocal: CartItem[] = [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) currentLocal = JSON.parse(raw);
    } catch {
      currentLocal = [];
    }

    try {
      const endpoint = currentLocal.length > 0 ? "/api/cart/sync" : "/api/cart";
      const method = currentLocal.length > 0 ? "PUT" : "GET";
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: currentLocal.length > 0 ? JSON.stringify({ items: currentLocal }) : undefined,
      });

      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.items)) {
        const normalized: CartItem[] = data.items.map((d: any) => ({
          variantKey: d.variantKey || makeVariantKey(String(d.product), d.color, d.size),
          productId: String(d.product),
          productName: d.productName,
          color: d.color || "",
          size: d.size || "",
          price: Number(d.price) || 0,
          imageUrl: d.imageUrl || "",
          quantity: Number(d.quantity) || 1,
        }));
        setItems(normalized);
      }
    } catch {
      // Keep local items if server is unreachable
    }
  }, []);

  // Runs initial server cart sync once hydration finishes
  useEffect(() => {
    if (hydrated) {
      syncCartWithServer();
    }
  }, [hydrated, syncCartWithServer]);

  // Adds a product variant to local state immediately and syncs to MongoDB if logged in
  const addToCart = useCallback(
    async (item: Omit<CartItem, "variantKey" | "quantity">, quantity = 1) => {
      const qty = Math.max(1, quantity);
      const variantKey = makeVariantKey(item.productId, item.color, item.size);

      setItems((prev) => {
        const idx = prev.findIndex((i) => i.variantKey === variantKey);
        if (idx > -1) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + qty, price: item.price };
          return copy;
        }
        return [...prev, { ...item, variantKey, quantity: qty }];
      });

      const token = getAuthToken();
      if (token) {
        try {
          await fetch(`${API_BASE}/api/cart/items`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              productId: item.productId,
              color: item.color || "",
              size: item.size || "",
              quantity: qty,
            }),
          });
        } catch {
          // Keep local update if request fails
        }
      }
    },
    []
  );

  // Updates quantity for a specific variant or removes it if quantity is 0 or less
  const updateQuantity = useCallback(async (variantKey: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) return prev.filter((i) => i.variantKey !== variantKey);
      return prev.map((i) => (i.variantKey === variantKey ? { ...i, quantity } : i));
    });

    const token = getAuthToken();
    if (token) {
      try {
        await fetch(`${API_BASE}/api/cart/items/${encodeURIComponent(variantKey)}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ quantity }),
        });
      } catch {
        // Keep local update if request fails
      }
    }
  }, []);

  // Removes a single variant item from local state and MongoDB
  const removeFromCart = useCallback(async (variantKey: string) => {
    setItems((prev) => prev.filter((i) => i.variantKey !== variantKey));

    const token = getAuthToken();
    if (token) {
      try {
        await fetch(`${API_BASE}/api/cart/items/${encodeURIComponent(variantKey)}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Keep local removal if request fails
      }
    }
  }, []);

  // Clears cart items from React state and localStorage
  const clearCartLocal = useCallback(() => {
    setItems([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Computes total item count and INR subtotal across all cart items
  const totals = useMemo(() => {
    const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    return { totalItems, subtotal };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        totalItems: totals.totalItems,
        subtotal: totals.subtotal,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCartLocal,
        syncCartWithServer,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

// Hook for components to read cart items and call cart actions
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}