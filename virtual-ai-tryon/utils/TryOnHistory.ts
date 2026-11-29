export const TRY_ON_HISTORY_KEY = "virtual_tryon_history";
const MAX_HISTORY_ITEMS = 8;

export interface TryOnHistoryItem {
    id: string;
    productId: string;
    productName: string;
    productCategory: string;
    price: number;
    color: string | null;
    size: string | null;
    garmentImageUrl: string;
    sourceMode: "personal" | "virtual";
    sourceLabel: string;
    resultImageUrl: string;
    createdAt: string;
}

export function readTryOnHistory(): TryOnHistoryItem[] {
    if (typeof window === "undefined") return [];

    try {
        const raw = localStorage.getItem(TRY_ON_HISTORY_KEY);
        if (!raw) return [];
        const parsed: unknown = JSON.parse(raw);
        return Array.isArray(parsed) ? (parsed as TryOnHistoryItem[]) : [];
    } catch {
        return [];
    }
}

export function saveTryOnHistoryItem(
    item: Omit<TryOnHistoryItem, "id" | "createdAt">,
): TryOnHistoryItem[] {
    const existing = readTryOnHistory();
    const newEntry: TryOnHistoryItem = {
        ...item,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: new Date().toISOString(),
    };

    const updated = [newEntry, ...existing].slice(0, MAX_HISTORY_ITEMS);
    localStorage.setItem(TRY_ON_HISTORY_KEY, JSON.stringify(updated));
    return updated;
}

export function clearTryOnHistory(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(TRY_ON_HISTORY_KEY);
}