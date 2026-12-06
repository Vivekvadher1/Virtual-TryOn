// Maps custom or compound color names to CSS background values for color swatches.
const COLOR_SWATCH_MAP: Record<string, string> = {
    // Neutrals & Whites
    white: "#ffffff",
    "crisp white": "#fbfbfb",
    "off-white": "#f8f7f4",
    ivory: "#fffff0",
    cream: "#fffdd0",
    ecru: "#ede6d6",
    beige: "#f5f5dc",
    "natural beige": "#ebe3cf",
    "stone beige": "#d8cfc0",
    stone: "#b8b0a2",
    sand: "#c2b280",
    oat: "#dfd3c3",
    oatmeal: "#d8cbb8",

    // Blacks & Grays
    black: "#18181b",
    "charcoal black": "#222428",
    "faded black": "#3b3d42",
    "washed black": "#323438",
    "black wash": "#2c2d30",
    obsidian: "#141417",
    charcoal: "#36454f",
    "slate gray": "#708090",
    slate: "#64748b",
    gray: "#808080",
    "warm gray": "#8c857b",
    "heather gray": "#9ca3af",
    "ash gray": "#b2b5b8",

    // Browns & Earth Tones
    brown: "#6b4423",
    tan: "#d2b48c",
    camel: "#c19a6b",
    espresso: "#3c2415",
    coffee: "#4b3621",
    chocolate: "#4a2c18",
    tobacco: "#71543d",
    "tobacco brown": "#71543d",
    bronze: "#8c6239",
    rust: "#b7410e",
    terracotta: "#c85a32",

    // Greens
    sage: "#9caf88",
    "sage green": "#9caf88",
    olive: "#556b2f",
    "deep olive": "#3b4721",
    "deep green": "#1b4332",
    forest: "#228b22",
    "forest green": "#228b22",
    emerald: "#10b981",
    teal: "#008080",

    // Blues
    "sky blue": "#87ceeb",
    "powder blue": "#b0e0e6",
    "light blue": "#add8e6",
    "chambray blue": "#6c8ebf",
    "vintage blue": "#5b7c99",
    "mid blue": "#3b6998",
    blue: "#2563eb",
    cobalt: "#0047ab",
    "royal blue": "#4169e1",
    indigo: "#3f51b5",
    "dark indigo": "#283593",
    "light wash": "#93b5d6",
    "slate blue": "#6a7fdb",
    navy: "#1b2a4a",
    "deep navy": "#0f1c36",
    "washed navy": "#2c3e66",
    "midnight blue": "#191970",

    // Purples, Reds, Pinks & Yellows
    lavender: "#b57edc",
    plum: "#8e4585",
    purple: "#7e22ce",
    blush: "#de98ab",
    crimson: "#dc143c",
    maroon: "#800000",
    burgundy: "#800020",
    wine: "#722f37",
    mustard: "#d4a017",
    gold: "#d4af37",
    champagne: "#f7e7ce",

    // Dual-Tone / Compound Colors
    "indigo/white": "linear-gradient(135deg, #3f51b5 50%, #ffffff 50%)",
    "maroon/cream": "linear-gradient(135deg, #800000 50%, #fffdd0 50%)",
    "olive/gold": "linear-gradient(135deg, #556b2f 50%, #d4af37 50%)",
    "navy/cream": "linear-gradient(135deg, #1b2a4a 50%, #fffdd0 50%)",
    "black/gray": "linear-gradient(135deg, #18181b 50%, #808080 50%)",
    "maroon/beige": "linear-gradient(135deg, #800000 50%, #f5f5dc 50%)",
    "navy/white": "linear-gradient(135deg, #1b2a4a 50%, #ffffff 50%)",
    "burgundy/cream": "linear-gradient(135deg, #800020 50%, #fffdd0 50%)",
    "olive/white": "linear-gradient(135deg, #556b2f 50%, #ffffff 50%)",
    "gray/black": "linear-gradient(135deg, #808080 50%, #18181b 50%)",
    "maroon/creme": "linear-gradient(135deg, #800000 50%, #fffdd0 50%)",
    "black/off-white": "linear-gradient(135deg, #18181b 50%, #f8f7f4 50%)",
    "forest/cream": "linear-gradient(135deg, #228b22 50%, #fffdd0 50%)",
    "olive/sand": "linear-gradient(135deg, #556b2f 50%, #c2b280 50%)",
    "ecru/black": "linear-gradient(135deg, #ede6d6 50%, #18181b 50%)",
    "sage/ivory": "linear-gradient(135deg, #9caf88 50%, #fffff0 50%)",
    "navy/sand": "linear-gradient(135deg, #1b2a4a 50%, #c2b280 50%)",
    "cobalt/white": "linear-gradient(135deg, #0047ab 50%, #ffffff 50%)",
    "sand/green": "linear-gradient(135deg, #c2b280 50%, #228b22 50%)",
    "black/white": "linear-gradient(135deg, #18181b 50%, #ffffff 50%)",
    "charcoal/black": "linear-gradient(135deg, #36454f 50%, #18181b 50%)",
    "navy/gray": "linear-gradient(135deg, #1b2a4a 50%, #808080 50%)",
    "black/gold": "linear-gradient(135deg, #18181b 50%, #d4af37 50%)",
    "teal/cream": "linear-gradient(135deg, #008080 50%, #fffdd0 50%)",
};

// Resolves a color name into a CSS color or gradient for swatch rendering.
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