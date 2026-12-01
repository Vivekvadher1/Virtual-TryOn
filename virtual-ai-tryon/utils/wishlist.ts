// export const WISHLIST_KEY = "wishlist";
// export const WISHLIST_UPDATED_EVENT = "wishlistUpdated";

// export interface WishlistItem {
//     productId: string;
//     color: string | null;
//     size: string | null;
//     updatedAt: string;
// }

// type StoredWishlistEntry = string | WishlistItem;

// // Normalize values before comparing variants.
// function normalizeValue(value: string | null): string {
//   return (value ?? "").trim().toLowerCase();
// }

// // Check whether two wishlist entries represent the same variant.
// function isSameVariant(
//   item: WishlistItem,
//   params: {
//     productId: string;
//     color: string | null;
//     size: string | null;
//   },
// ): boolean {
//   return (
//     item.productId === params.productId &&
//     normalizeValue(item.color) === normalizeValue(params.color) &&
//     normalizeValue(item.size) === normalizeValue(params.size)
//   );
// }

// function notifyWishlistUpdated(items: WishlistItem[]): void {
//     if (typeof window === "undefined") return;
//     window.dispatchEvent(
//         new CustomEvent<WishlistItem[]>(WISHLIST_UPDATED_EVENT, {
//             detail: items,
//         }),
//     );
// }

// export function writeWishlist(items: WishlistItem[]): boolean {
//     if (typeof window === "undefined") return false;
//     try {
//         localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
//         notifyWishlistUpdated(items);
//         return true;
//     } catch {
//         return false;
//     }
// }

// export function readWishlist(): WishlistItem[] {
//     if (typeof window === "undefined") return [];

//     try {
//         const raw = localStorage.getItem(WISHLIST_KEY);
//         if (!raw) return [];

//         const parsed: unknown = JSON.parse(raw);
//         if (!Array.isArray(parsed)) return [];

//         return (parsed as StoredWishlistEntry[])
//             .map((entry): WishlistItem | null => {
//                 if (typeof entry === "string") {
//                     return {
//                         productId: entry,
//                         color: null,
//                         size: null,
//                         updatedAt: new Date(0).toISOString(),
//                     };
//                 }
//                 if (entry && typeof entry.productId === "string") {
//                     return {
//                         productId: entry.productId,
//                         color: entry.color ?? null,
//                         size: entry.size ?? null,
//                         updatedAt: entry.updatedAt ?? new Date().toISOString(),
//                     };
//                 }
//                 return null;
//             })
//             .filter((item): item is WishlistItem => item !== null);
//     } catch {
//         return [];
//     }
// }

// // Get all saved variants for a product, or the first saved item if needed.
// export function getWishlistItem(productId: string): WishlistItem | undefined {
//     return readWishlist().find((item) => item.productId === productId);
// }

// export function toggleWishlistVariant(params: {
//     productId: string;
//     color: string | null;
//     size: string | null;
// }): { items: WishlistItem[]; isWishlisted: boolean } {
//     const current = readWishlist();
//     const exists = current.some((item) => item.productId === params.productId);

//     const nextItems = exists
//         ? current.filter((item) => item.productId !== params.productId)
//         : [
//             {
//                 productId: params.productId,
//                 color: params.color,
//                 size: params.size,
//                 updatedAt: new Date().toISOString(),
//             },
//             ...current,
//         ];

//     writeWishlist(nextItems);
//     return { items: nextItems, isWishlisted: !exists };
// }

// export function removeWishlistItem(productId: string): WishlistItem[] {
//     const nextItems = readWishlist().filter(
//         (item) => item.productId !== productId,
//     );
//     writeWishlist(nextItems);
//     return nextItems;
// }


export const WISHLIST_KEY = "wishlist";
export const WISHLIST_UPDATED_EVENT = "wishlistUpdated";

export interface WishlistItem {
    productId: string;
    color: string | null;
    size: string | null;
    updatedAt: string;
}

type StoredWishlistEntry = string | WishlistItem;

// Normalize values before comparing variants.
function normalizeValue(value: string | null): string {
    return (value ?? "").trim().toLowerCase();
}

// Check whether two wishlist entries represent the same variant.
function isSameVariant(
    item: WishlistItem,
    params: {
        productId: string;
        color: string | null;
        size: string | null;
    },
): boolean {
    return (
        item.productId === params.productId &&
        normalizeValue(item.color) === normalizeValue(params.color) &&
        normalizeValue(item.size) === normalizeValue(params.size)
    );
}

function notifyWishlistUpdated(items: WishlistItem[]): void {
    if (typeof window === "undefined") return;

    window.dispatchEvent(
        new CustomEvent<WishlistItem[]>(WISHLIST_UPDATED_EVENT, {
            detail: items,
        }),
    );
}

export function writeWishlist(items: WishlistItem[]): boolean {
    if (typeof window === "undefined") return false;

    try {
        localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
        notifyWishlistUpdated(items);
        return true;
    } catch {
        return false;
    }
}

export function readWishlist(): WishlistItem[] {
    if (typeof window === "undefined") return [];

    try {
        const raw = localStorage.getItem(WISHLIST_KEY);
        if (!raw) return [];

        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];

        return (parsed as StoredWishlistEntry[])
            .map((entry): WishlistItem | null => {
                if (typeof entry === "string") {
                    return {
                        productId: entry,
                        color: null,
                        size: null,
                        updatedAt: new Date(0).toISOString(),
                    };
                }

                if (entry && typeof entry.productId === "string") {
                    return {
                        productId: entry.productId,
                        color: entry.color ?? null,
                        size: entry.size ?? null,
                        updatedAt: entry.updatedAt ?? new Date().toISOString(),
                    };
                }

                return null;
            })
            .filter((item): item is WishlistItem => item !== null);
    } catch {
        return [];
    }
}

// Get all saved variants for a product, or the first saved item if needed.
export function getWishlistItem(
    productId: string,
    color?: string | null,
    size?: string | null,
): WishlistItem | undefined {
    const items = readWishlist();

    if (arguments.length === 1) {
        return items.find((item) => item.productId === productId);
    }

    return items.find((item) =>
        isSameVariant(item, {
            productId,
            color: color ?? null,
            size: size ?? null,
        }),
    );
}

export function toggleWishlistVariant(params: {
    productId: string;
    color: string | null;
    size: string | null;
}): { items: WishlistItem[]; isWishlisted: boolean } {
    const current = readWishlist();

    const exists = current.some((item) =>
        isSameVariant(item, params),
    );

    const nextItems = exists
        ? current.filter((item) => !isSameVariant(item, params))
        : [
            {
                productId: params.productId,
                color: params.color,
                size: params.size,
                updatedAt: new Date().toISOString(),
            },
            ...current,
        ];

    writeWishlist(nextItems);

    return {
        items: nextItems,
        isWishlisted: !exists,
    };
}

// Remove one specific variant, or all variants when only productId is supplied.
export function removeWishlistItem(
    productId: string,
    color?: string | null,
    size?: string | null,
): WishlistItem[] {
    const nextItems =
        arguments.length === 1
            ? readWishlist().filter((item) => item.productId !== productId)
            : readWishlist().filter(
                (item) =>
                    !isSameVariant(item, {
                        productId,
                        color: color ?? null,
                        size: size ?? null,
                    }),
            );

    writeWishlist(nextItems);

    return nextItems;
}
