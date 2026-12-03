/**
 * Shared TypeScript types, product schema constants, and form helpers
 * for the Admin Dashboard.
 */

export const PRODUCT_CATEGORIES = [
    "Tops",
    "Bottoms",
    "Dresses",
    "Outerwear",
    "Ethnic Wear",
] as const;

export const PRODUCT_GENDERS = ["Unisex", "Men", "Women"] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
export type ProductGender = (typeof PRODUCT_GENDERS)[number];

export interface ColorVariantItem {
    color: string;
    image: string;
    imagePublicId: string;
}

export interface ColorVariantRow extends ColorVariantItem {
    // Unique client-side key so React never warns or reuses DOM nodes across edits
    rowId: string;
}

export interface ProductItem {
    _id: string;
    name: string;
    category: ProductCategory;
    price: number;
    image: string;
    imagePublicId: string;
    description: string;
    sizes: string[];
    colors: string[];
    gender: ProductGender;
    colorVariants: ColorVariantItem[];
    createdAt?: string;
}

export interface AdminStatsData {
    totalProducts: number;
    totalUsers: number;
    adminUsers: number;
}

export interface AdminUserRow {
    _id: string;
    name: string;
    email: string;
    role: "user" | "admin";
    createdAt?: string;
}

export interface ProductFormState {
    name: string;
    category: ProductCategory;
    gender: ProductGender;
    price: string;
    description: string;
    sizesText: string;
    colorsText: string;
    image: string;
    imagePublicId: string;
    colorVariants: ColorVariantRow[];
}

export function createVariantRow(
    partial: Partial<ColorVariantItem> = {},
): ColorVariantRow {
    return {
        rowId: `variant-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        color: partial.color ?? "",
        image: partial.image ?? "",
        imagePublicId: partial.imagePublicId ?? "",
    };
}

export function createEmptyProductForm(): ProductFormState {
    return {
        name: "",
        category: "Tops",
        gender: "Unisex",
        price: "",
        description: "",
        sizesText: "S, M, L, XL",
        colorsText: "",
        image: "",
        imagePublicId: "",
        colorVariants: [],
    };
}