export const FREE_DELIVERY_THRESHOLD = 1999;
export const STANDARD_DELIVERY_FEE = 99;

export function formatInr(amount: number): string {
    return `₹${Math.round(amount).toLocaleString("en-IN")}`;
}

export function calculateOrderTotals(subtotal: number, itemCount: number) {
    const deliveryFee =
        itemCount > 0 && subtotal < FREE_DELIVERY_THRESHOLD
            ? STANDARD_DELIVERY_FEE
            : 0;

    return {
        deliveryFee,
        totalPayable: subtotal + deliveryFee,
    };
}