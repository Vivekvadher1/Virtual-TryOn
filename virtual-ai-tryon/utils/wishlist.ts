export const WISHLIST_KEY = "wishlist";

export interface WishlistItem {
    productId: string;
    color: string | null;
    size: string | null;
    updatedAt: string;
}

type StoredWishlistEntry = string | WishlistItem;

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

export function getWishlistItem(productId: string): WishlistItem | undefined {
    return readWishlist().find((item) => item.productId === productId);
}

export function toggleWishlistVariant(params: {
    productId: string;
    color: string | null;
    size: string | null;
}): { items: WishlistItem[]; isWishlisted: boolean } {
    const current = readWishlist();
    const exists = current.some((item) => item.productId === params.productId);

    const nextItems = exists
        ? current.filter((item) => item.productId !== params.productId)
        : [
            {
                productId: params.productId,
                color: params.color,
                size: params.size,
                updatedAt: new Date().toISOString(),
            },
            ...current,
        ];

    localStorage.setItem(WISHLIST_KEY, JSON.stringify(nextItems));
    return { items: nextItems, isWishlisted: !exists };
}

export function removeWishlistItem(productId: string): WishlistItem[] {
    const nextItems = readWishlist().filter(
        (item) => item.productId !== productId,
    );
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(nextItems));
    return nextItems;
}