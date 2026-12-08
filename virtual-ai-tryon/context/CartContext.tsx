// "use client";

// import React, {
//   createContext,
//   useCallback,
//   useContext,
//   useEffect,
//   useMemo,
//   useState,
// } from "react";
// import { AUTH_UPDATED_EVENT, getAuthHeaders, getAuthToken } from "@/utils/auth";

// export interface CartItem {
//   variantKey: string;
//   productId: string;
//   productName: string;
//   color?: string;
//   size?: string;
//   price: number;
//   imageUrl?: string;
//   quantity: number;
// }

// interface CartContextValue {
//   items: CartItem[];
//   totalItems: number;
//   subtotal: number;
//   addToCart: (
//     item: Omit<CartItem, "variantKey" | "quantity">,
//     quantity?: number,
//   ) => Promise<void>;
//   updateQuantity: (variantKey: string, quantity: number) => Promise<void>;
//   removeFromCart: (variantKey: string) => Promise<void>;
//   clearCartLocal: () => void;
//   syncCartWithServer: (mergeLocal?: boolean) => Promise<void>;
// }

// const STORAGE_KEY = "virtualai_cart_v1";
// const API_BASE =
//   process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";

// const CartContext = createContext<CartContextValue | null>(null);

// // Builds a unique key per product + color + size so variants stay separate
// function makeVariantKey(productId: string, color = "", size = "") {
//   return `${productId}__${color.trim()}__${size.trim()}`;
// }

// // Normalizes raw cart items from API responses into CartItem objects
// function normalizeServerItems(rawItems: any[]): CartItem[] {
//   return rawItems.map((d: any) => {
//     const productId = String(d.productId || d.product || "");
//     const color = d.color || "";
//     const size = d.size || "";
//     return {
//       variantKey: d.variantKey || makeVariantKey(productId, color, size),
//       productId,
//       productName: d.productName || d.title || "Item",
//       color,
//       size,
//       price: Number(d.price) || 0,
//       imageUrl: d.imageUrl || "",
//       quantity: Math.max(1, Number(d.quantity) || 1),
//     };
//   });
// }

// // Provides cart state backed by localStorage and synced with MongoDB when signed in
// export function CartProvider({ children }: { children: React.ReactNode }) {
//   const [items, setItems] = useState<CartItem[]>([]);
//   const [hydrated, setHydrated] = useState(false);

//   // Loads saved cart items from localStorage on initial mount
//   useEffect(() => {
//     try {
//       const raw = localStorage.getItem(STORAGE_KEY);
//       if (raw) {
//         const parsed = JSON.parse(raw);
//         if (Array.isArray(parsed)) {
//           setItems(parsed);
//         }
//       }
//     } catch {
//       // Ignore invalid JSON in localStorage
//     } finally {
//       setHydrated(true);
//     }
//   }, []);

//   // Persists current cart items to localStorage whenever state changes after hydration
//   useEffect(() => {
//     if (!hydrated) return;
//     try {
//       localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
//     } catch {
//       // Ignore storage quota errors
//     }
//   }, [items, hydrated]);

//   // Fetches server cart on refresh, or merges local items into MongoDB on login
//   const syncCartWithServer = useCallback(async (mergeLocal = false) => {
//     const token = getAuthToken();
//     if (!token) return;

//     let currentLocal: CartItem[] = [];
//     try {
//       const raw = localStorage.getItem(STORAGE_KEY);
//       if (raw) {
//         const parsed = JSON.parse(raw);
//         if (Array.isArray(parsed)) currentLocal = parsed;
//       }
//     } catch {
//       currentLocal = [];
//     }

//     try {
//       const shouldMerge = mergeLocal && currentLocal.length > 0;
//       const res = await fetch(
//         `${API_BASE}${shouldMerge ? "/api/cart/sync" : "/api/cart"}`,
//         {
//           method: shouldMerge ? "PUT" : "GET",
//           headers: getAuthHeaders({ "Content-Type": "application/json" }),
//           body: shouldMerge
//             ? JSON.stringify({ items: currentLocal })
//             : undefined,
//         },
//       );

//       if (!res.ok) return;
//       const data = await res.json();

//       if (Array.isArray(data.items)) {
//         const normalized = normalizeServerItems(data.items);
//         // Preserve local items if server returns empty while local has items
//         if (normalized.length > 0 || currentLocal.length === 0) {
//           setItems(normalized);
//         }
//       }
//     } catch {
//       // Keep local items if server is unreachable
//     }
//   }, []);

//   // Loads server cart on mount and merges guest items when auth state changes to logged-in
//   useEffect(() => {
//     if (!hydrated) return;
//     syncCartWithServer(false);

//     const handleAuthChange = () => {
//       if (getAuthToken()) {
//         syncCartWithServer(true);
//       } else {
//         setItems([]);
//         try {
//           localStorage.removeItem(STORAGE_KEY);
//         } catch {
//           // Ignore storage errors
//         }
//       }
//     };

//     window.addEventListener(AUTH_UPDATED_EVENT, handleAuthChange);
//     return () => {
//       window.removeEventListener(AUTH_UPDATED_EVENT, handleAuthChange);
//     };
//   }, [hydrated, syncCartWithServer]);

//   // Adds a product variant to state and syncs with MongoDB if logged in
//   const addToCart = useCallback(
//     async (item: Omit<CartItem, "variantKey" | "quantity">, quantity = 1) => {
//       const qty = Math.max(1, quantity);
//       const variantKey = makeVariantKey(item.productId, item.color, item.size);

//       setItems((prev) => {
//         const idx = prev.findIndex((i) => i.variantKey === variantKey);
//         if (idx > -1) {
//           const copy = [...prev];
//           copy[idx] = {
//             ...copy[idx],
//             quantity: copy[idx].quantity + qty,
//             price: item.price,
//           };
//           return copy;
//         }
//         return [...prev, { ...item, variantKey, quantity: qty }];
//       });

//       if (getAuthToken()) {
//         try {
//           await fetch(`${API_BASE}/api/cart/items`, {
//             method: "POST",
//             headers: getAuthHeaders({ "Content-Type": "application/json" }),
//             body: JSON.stringify({
//               productId: item.productId,
//               color: item.color || "",
//               size: item.size || "",
//               quantity: qty,
//             }),
//           });
//         } catch {
//           // Keep local update if request fails
//         }
//       }
//     },
//     [],
//   );

//   // Updates quantity for a specific variant or removes it if quantity is 0 or less
//   const updateQuantity = useCallback(
//     async (variantKey: string, quantity: number) => {
//       setItems((prev) => {
//         if (quantity <= 0) {
//           return prev.filter((i) => i.variantKey !== variantKey);
//         }
//         return prev.map((i) =>
//           i.variantKey === variantKey ? { ...i, quantity } : i,
//         );
//       });

//       if (getAuthToken()) {
//         try {
//           await fetch(
//             `${API_BASE}/api/cart/items/${encodeURIComponent(variantKey)}`,
//             {
//               method: "PATCH",
//               headers: getAuthHeaders({ "Content-Type": "application/json" }),
//               body: JSON.stringify({ quantity }),
//             },
//           );
//         } catch {
//           // Keep local update if request fails
//         }
//       }
//     },
//     [],
//   );

//   // Removes a single variant item from state and MongoDB
//   const removeFromCart = useCallback(async (variantKey: string) => {
//     setItems((prev) => prev.filter((i) => i.variantKey !== variantKey));

//     if (getAuthToken()) {
//       try {
//         await fetch(
//           `${API_BASE}/api/cart/items/${encodeURIComponent(variantKey)}`,
//           {
//             method: "DELETE",
//             headers: getAuthHeaders(),
//           },
//         );
//       } catch {
//         // Keep local removal if request fails
//       }
//     }
//   }, []);

//   // Clears cart items from React state and localStorage
//   const clearCartLocal = useCallback(() => {
//     setItems([]);
//     try {
//       localStorage.removeItem(STORAGE_KEY);
//     } catch {
//       // Ignore storage errors
//     }
//   }, []);

//   // Computes total item count and INR subtotal across all cart items
//   const totals = useMemo(() => {
//     const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
//     const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
//     return { totalItems, subtotal };
//   }, [items]);

//   return (
//     <CartContext.Provider
//       value={{
//         items,
//         totalItems: totals.totalItems,
//         subtotal: totals.subtotal,
//         addToCart,
//         updateQuantity,
//         removeFromCart,
//         clearCartLocal,
//         syncCartWithServer,
//       }}
//     >
//       {children}
//     </CartContext.Provider>
//   );
// }

// // Hook for components to read cart items and call cart actions
// export function useCart() {
//   const ctx = useContext(CartContext);
//   if (!ctx) throw new Error("useCart must be used within CartProvider");
//   return ctx;
// }

"use client";
 
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AUTH_UPDATED_EVENT, getAuthHeaders, getAuthToken } from "@/utils/auth";
 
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
    quantity?: number,
  ) => Promise<void>;
  updateQuantity: (variantKey: string, quantity: number) => Promise<void>;
  removeFromCart: (variantKey: string) => Promise<void>;
  clearCartLocal: () => void;
  syncCartWithServer: (mergeLocal?: boolean) => Promise<void>;
}
 
const STORAGE_KEY = "virtualai_cart_v1";
const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() || "http://localhost:5000";
 
const CartContext = createContext<CartContextValue | null>(null);
 
// Builds a unique key per product + color + size so variants stay separate
function makeVariantKey(productId: string, color = "", size = "") {
  return `${productId}__${color.trim()}__${size.trim()}`;
}
 
// Normalizes raw cart items from API responses into CartItem objects
function normalizeServerItems(rawItems: any[]): CartItem[] {
  return rawItems.map((d: any) => {
    const productId = String(d.productId || d.product || "");
    const color = d.color || "";
    const size = d.size || "";
    return {
      variantKey: d.variantKey || makeVariantKey(productId, color, size),
      productId,
      productName: d.productName || d.title || "Item",
      color,
      size,
      price: Number(d.price) || 0,
      imageUrl: d.imageUrl || "",
      quantity: Math.max(1, Number(d.quantity) || 1),
    };
  });
}
 
// Provides cart state backed by localStorage and synced with MongoDB when signed in
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  // Tracks login state so guest items are merged only on a real logged-out -> logged-in change
  const wasLoggedIn = useRef(false);
 
  // Loads saved cart items from localStorage on initial mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
    } catch {
      // Ignore invalid JSON in localStorage
    } finally {
      setHydrated(true);
    }
  }, []);
 
  // Persists current cart items to localStorage whenever state changes after hydration
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items, hydrated]);
 
  // Fetches server cart on refresh, or merges local items into MongoDB on login
  const syncCartWithServer = useCallback(async (mergeLocal = false) => {
    const token = getAuthToken();
    if (!token) return;
 
    let currentLocal: CartItem[] = [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) currentLocal = parsed;
      }
    } catch {
      currentLocal = [];
    }
 
    try {
      const shouldMerge = mergeLocal && currentLocal.length > 0;
      const res = await fetch(
        `${API_BASE}${shouldMerge ? "/api/cart/sync" : "/api/cart"}`,
        {
          method: shouldMerge ? "PUT" : "GET",
          headers: getAuthHeaders({ "Content-Type": "application/json" }),
          body: shouldMerge
            ? JSON.stringify({ items: currentLocal })
            : undefined,
        },
      );
 
      if (!res.ok) return;
      const data = await res.json();
 
      if (Array.isArray(data.items)) {
        const normalized = normalizeServerItems(data.items);
        // Preserve local items if server returns empty while local has items
        if (normalized.length > 0 || currentLocal.length === 0) {
          setItems(normalized);
        }
      }
    } catch {
      // Keep local items if server is unreachable
    }
  }, []);
 
  // Loads server cart on mount and merges guest items when auth state changes to logged-in
  useEffect(() => {
    if (!hydrated) return;
    wasLoggedIn.current = Boolean(getAuthToken());
    syncCartWithServer(false);
 
    // AUTH_UPDATED_EVENT also fires on profile refreshes, so only merge on a real login
    const handleAuthChange = () => {
      const loggedIn = Boolean(getAuthToken());
      if (loggedIn && !wasLoggedIn.current) {
        syncCartWithServer(true);
      } else if (!loggedIn) {
        setItems([]);
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          // Ignore storage errors
        }
      }
      wasLoggedIn.current = loggedIn;
    };
 
    window.addEventListener(AUTH_UPDATED_EVENT, handleAuthChange);
    return () => {
      window.removeEventListener(AUTH_UPDATED_EVENT, handleAuthChange);
    };
  }, [hydrated, syncCartWithServer]);
 
  // Adds a product variant to state and syncs with MongoDB if logged in
  const addToCart = useCallback(
    async (item: Omit<CartItem, "variantKey" | "quantity">, quantity = 1) => {
      const qty = Math.max(1, quantity);
      const variantKey = makeVariantKey(item.productId, item.color, item.size);
 
      setItems((prev) => {
        const idx = prev.findIndex((i) => i.variantKey === variantKey);
        if (idx > -1) {
          const copy = [...prev];
          copy[idx] = {
            ...copy[idx],
            quantity: copy[idx].quantity + qty,
            price: item.price,
          };
          return copy;
        }
        return [...prev, { ...item, variantKey, quantity: qty }];
      });
 
      if (getAuthToken()) {
        try {
          await fetch(`${API_BASE}/api/cart/items`, {
            method: "POST",
            headers: getAuthHeaders({ "Content-Type": "application/json" }),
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
    [],
  );
 
  // Updates quantity for a specific variant or removes it if quantity is 0 or less
  const updateQuantity = useCallback(
    async (variantKey: string, quantity: number) => {
      setItems((prev) => {
        if (quantity <= 0) {
          return prev.filter((i) => i.variantKey !== variantKey);
        }
        return prev.map((i) =>
          i.variantKey === variantKey ? { ...i, quantity } : i,
        );
      });
 
      if (getAuthToken()) {
        try {
          await fetch(
            `${API_BASE}/api/cart/items/${encodeURIComponent(variantKey)}`,
            {
              method: "PATCH",
              headers: getAuthHeaders({ "Content-Type": "application/json" }),
              body: JSON.stringify({ quantity }),
            },
          );
        } catch {
          // Keep local update if request fails
        }
      }
    },
    [],
  );
 
  // Removes a single variant item from state and MongoDB
  const removeFromCart = useCallback(async (variantKey: string) => {
    setItems((prev) => prev.filter((i) => i.variantKey !== variantKey));
 
    if (getAuthToken()) {
      try {
        await fetch(
          `${API_BASE}/api/cart/items/${encodeURIComponent(variantKey)}`,
          {
            method: "DELETE",
            headers: getAuthHeaders(),
          },
        );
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