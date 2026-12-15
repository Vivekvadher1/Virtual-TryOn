# Virtual Try-On Website — Midnight Velvet Design System & Migration Tracker

## 1. Visual & Brand Tokens (LOCKED — DO NOT CHANGE)

- **Theme:** Midnight Velvet (Luxury Private Fitting Room)
- **Background:** `#12100E` (Warm Obsidian)
- **Elevated Cards / Panels:** `#1C1916` (Dark Espresso)
- **Borders / Hairlines:** `1px solid #332D27` (Antique Bronze)
- **Primary Text:** `#F5F2EB` (Warm Pearl)
- **Secondary Text:** `#A8A095` (Warm Taupe)
- **Primary CTA Accent:** `#D4AF37` (Metallic Champagne Gold) with `#12100E` bold text
- **Typography:** `Bodoni Moda` (Headings, weight 600/700, tracking -0.02em) + `Manrope` (UI & Body, weight 400/500)
- **Geometry:** Sharp luxury `4px` border-radius on cards, inputs, and buttons.

## 2. Target Component Structure

1. **Split-Screen Hero:** Left (45%) headline, gold CTA, 3 clickable preset model avatars; Right (55%) draggable before/after slider with `#D4AF37` divider.
2. **3-Column Try-On Studio:** Left (`280px`) model upload/history, Center (fluid `3:4` canvas with gold AI scan laser), Right (`320px`) garment category tabs & size pills.

## 3. Motion & GSAP Rules

- Staggered hero entrance (`y: 24 -> 0`, `opacity: 0 -> 1`, `0.8s power3.out`).
- Champagne gold scanning laser (`#D4AF37`) during API try-on loading states.
- `400ms` silk crossfade when swapping rendered outfits.

## 4. Migration Checklist (Update after every completed task)

- [ ] Phase 1: Repository audit & CSS/Tailwind token setup
- [ ] Phase 2: Global Navbar & Split-Screen Hero redesign
- [ ] Phase 3: 3-Column Try-On Studio & GSAP animations
- [ ] Phase 4: Mobile sticky bar & API hook verification
