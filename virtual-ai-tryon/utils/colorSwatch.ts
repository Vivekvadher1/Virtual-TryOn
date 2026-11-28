// Maps custom or compound color names to CSS background values for color swatches.
const COLOR_SWATCH_MAP: Record<string, string> = {
    // Neutrals & Whites
    white: "#ffffff",
    "off-white": "#f8f7f4",
    ivory: "#fffff0",
    cream: "#fffdd0",
    ecru: "#ede6d6",
    beige: "#f5f5dc",
    "stone beige": "#d8cfc0",
    sand: "#c2b280",

    // Blacks & Grays
    black: "#18181b",
    "black wash": "#2c2d30",
    charcoal: "#36454f",
    "slate gray": "#708090",
    gray: "#808080",

    // Browns & Earth Tones
    espresso: "#3c2415",
    "tobacco brown": "#71543d",
    bronze: "#8c6239",
    rust: "#b7410e",

    // Greens
    sage: "#9caf88",
    "sage green": "#9caf88",
    olive: "#556b2f",
    "deep olive": "#3b4721",
    "forest green": "#228b22",
    teal: "#008080",

    // Blues
    "powder blue": "#b0e0e6",
    "light blue": "#add8e6",
    blue: "#2563eb",
    cobalt: "#0047ab",
    "royal blue": "#4169e1",
    indigo: "#3f51b5",
    navy: "#1b2a4a",

    // Reds, Pinks & Yellows
    blush: "#de98ab",
    crimson: "#dc143c",
    maroon: "#800000",
    burgundy: "#800020",
    wine: "#722f37",
    mustard: "#d4a017",
    gold: "#d4af37",

    // Dual-Tone / Compound Colors
    "indigo/white": "linear-gradient(135deg, #3f51b5 50%, #ffffff 50%)",
    "maroon/cream": "linear-gradient(135deg, #800000 50%, #fffdd0 50%)",
    "olive/gold": "linear-gradient(135deg, #556b2f 50%, #d4af37 50%)",
    "navy/cream": "linear-gradient(135deg, #1b2a4a 50%, #fffdd0 50%)",
    "black/gray": "linear-gradient(135deg, #18181b 50%, #808080 50%)",
    "maroon/beige": "linear-gradient(135deg, #800000 50%, #f5f5dc 50%)",
};

export function getSwatchBackground(colorName: string): string {
    const key = colorName.trim().toLowerCase();

    if (COLOR_SWATCH_MAP[key]) {
        return COLOR_SWATCH_MAP[key];
    }

    if (key.includes("/")) {
        const [first, second] = key.split("/").map((part) => part.trim());
        const c1 = COLOR_SWATCH_MAP[first] || first;
        const c2 = COLOR_SWATCH_MAP[second] || second;
        return `linear-gradient(135deg, ${c1} 50%, ${c2} 50%)`;
    }

    return key;
}