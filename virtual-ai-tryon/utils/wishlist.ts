/**
 * Local-only wishlist utility backed by `localStorage`.
 * Broadcasts `WISHLIST_UPDATED_EVENT` so Navbar badges, product details,
 * and `/wishlist` stay in sync without extra network calls.
 */

export const WISHLIST_KEY = "wishlist";
export const WISHLIST_UPDATED_EVENT = "wishlistUpdated";

export interface WishlistItem {
    productId: string;
    color: string | null;
    size: string | null;
    updatedAt: number;
}

type StoredWishlistEntry =
    | string
    | {
        productId?: string;
        color?: string | null;
        size?: string | null;
        updatedAt?: number | string;
    };

function parseTimestamp(value: unknown, fallback = Date.now()): number {
    if (typeof value === "number" && Number.isFinite(value)) {
        return value;
    }
    if (typeof value === "string" && value.trim()) {
        const asNum = Number(value);
        if (Number.isFinite(asNum)) return asNum;
        const parsedMs = Date.parse(value);
        if (!Number.isNaN(parsedMs)) return parsedMs;
    }
    return fallback;
}

function normalizeValue(value: string | null | undefined): string {
    return (value ?? "").trim().toLowerCase();
}

function isSameVariant(
    item: Pick<WishlistItem, "productId" | "color" | "size">,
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
                if (typeof entry === "string" && entry.trim()) {
                    return {
                        productId: entry.trim(),
                        color: null,
                        size: null,
                        updatedAt: 0,
                    };
                }

                if (
                    entry &&
                    typeof entry === "object" &&
                    typeof entry.productId === "string" &&
                    entry.productId.trim()
                ) {
                    return {
                        productId: entry.productId.trim(),
                        color:
                            typeof entry.color === "string" && entry.color.trim()
                                ? entry.color.trim()
                                : null,
                        size:
                            typeof entry.size === "string" && entry.size.trim()
                                ? entry.size.trim()
                                : null,
                        updatedAt: parseTimestamp(entry.updatedAt, Date.now()),
                    };
                }

                return null;
            })
            .filter((item): item is WishlistItem => item !== null);
    } catch {
        return [];
    }
}

export function getWishlistItem(
    productId: string,
    color?: string | null,
    size?: string | null,
): WishlistItem | undefined {
    const items = readWishlist();

    if (color === undefined && size === undefined) {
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
    const normalizedParams = {
        productId: params.productId.trim(),
        color: params.color?.trim() || null,
        size: params.size?.trim() || null,
    };

    const exists = current.some((item) => isSameVariant(item, normalizedParams));

    const nextItems = exists
        ? current.filter((item) => !isSameVariant(item, normalizedParams))
        : [
            {
                ...normalizedParams,
                updatedAt: Date.now(),
            },
            ...current,
        ];

    writeWishlist(nextItems);

    return {
        items: nextItems,
        isWishlisted: !exists,
    };
}

export function removeWishlistItem(
    productId: string,
    color?: string | null,
    size?: string | null,
): WishlistItem[] {
    const current = readWishlist();
    const nextItems =
        color === undefined && size === undefined
            ? current.filter((item) => item.productId !== productId)
            : current.filter(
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

export function subscribeWishlistUpdates(onChange: () => void): () => void {
    if (typeof window === "undefined") return () => { };

    window.addEventListener(WISHLIST_UPDATED_EVENT, onChange);
    window.addEventListener("storage", onChange);

    return () => {
        window.removeEventListener(WISHLIST_UPDATED_EVENT, onChange);
        window.removeEventListener("storage", onChange);
    };
}