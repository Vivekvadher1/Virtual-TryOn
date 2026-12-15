## 4. Migration Checklist

### Completed

- [ ] Phase 1: Repository audit and design-system inspection
- [ ] Phase 1: Midnight Velvet CSS/Tailwind token implementation
- [ ] Phase 1: Bodoni Moda and Manrope font integration
- [ ] Phase 1: Centralized GSAP setup
- [ ] Phase 1: Global foundation build and lint verification

**Note:** The global foundation code has been prepared but has not yet been applied or tested. No implementation files are considered completed.

### Up Next

**Phase 1 — Apply and Verify Foundation**

- [ ] `virtual-ai-tryon/app/globals.css`
- [ ] `virtual-ai-tryon/app/layout.tsx`
- [ ] `virtual-ai-tryon/lib/gsap.ts`
- [ ] Install `gsap` and `@gsap/react` dependencies
- [ ] Verify development server, lint, and production build

**Phase 2 — Global Navbar and Split-Screen Hero**

- [ ] `virtual-ai-tryon/components/layout/Navbar.tsx`
- [ ] `virtual-ai-tryon/app/styles/Navbar.css`
- [ ] Inspect and identify the existing homepage Hero component and its stylesheet before editing.
- [ ] Implement the 45/55 split-screen hero layout.
- [ ] Add three clickable preset model avatars.
- [ ] Implement the draggable before/after comparison slider with champagne-gold divider.
- [ ] Add staggered GSAP hero entrance animation.

**Phase 3 — Three-Column Try-On Studio**

- [ ] `virtual-ai-tryon/app/explore/try-on/page.tsx`
- [ ] `virtual-ai-tryon/components/try-on/TryOnSourceSection.tsx`
- [ ] `virtual-ai-tryon/components/try-on/TryOnProductPanel.tsx`
- [ ] `virtual-ai-tryon/components/try-on/TryOnResultSection.tsx`
- [ ] `virtual-ai-tryon/components/try-on/TryOnRecentHistory.tsx`
- [ ] `virtual-ai-tryon/app/styles/TryOn.css`
- [ ] `virtual-ai-tryon/app/styles/TryOnSourceSection.css`
- [ ] `virtual-ai-tryon/app/styles/TryOnProductPanel.css`
- [ ] `virtual-ai-tryon/app/styles/TryOnResultSection.css`
- [ ] `virtual-ai-tryon/app/styles/TryOnRecentHistory.css`
- [ ] Implement the 280px / fluid / 320px desktop workspace.
- [ ] Add the champagne-gold AI scanning laser during generation.
- [ ] Add 400ms outfit-swap crossfade.

**Phase 4 — Mobile and Final Verification**

- [ ] Implement responsive studio layout.
- [ ] Implement mobile sticky Generate action.
- [ ] Verify upload, product selection, color, size, generation, retry, download, and history.
- [ ] Verify authentication and existing API integration.
- [ ] Run lint and production build.

### Active Notes — Preserve Across Chats

**Locked Design System**

- Theme: Midnight Velvet. No theme switcher.
- Background: `#12100E`
- Elevated panels: `#1C1916`
- Raised surfaces: `#24201C`
- Borders: `#332D27`
- Primary text: `#F5F2EB`
- Secondary text: `#A8A095`
- Primary accent: `#D4AF37`
- Accent hover: `#E2C46A`
- Accent foreground: `#12100E`
- Heading font: Bodoni Moda (600/700, tracking `-0.02em`)
- Body/UI font: Manrope (400/500)
- Border radius: `4px`

**Planned CSS Variables**

- `--mv-background`
- `--mv-surface`
- `--mv-surface-raised`
- `--mv-border`
- `--mv-text`
- `--mv-text-muted`
- `--mv-accent`
- `--mv-accent-hover`
- `--mv-accent-foreground`
- `--mv-font-heading`
- `--mv-font-body`
- `--mv-radius`

These variables have been proposed in the prepared foundation code; confirm implementation before relying on them.

**Planned Tailwind Utilities**

- `bg-midnight`
- `bg-velvet`
- `bg-velvet-raised`
- `border-antique-bronze`
- `text-warm-pearl`
- `text-warm-taupe`
- `bg-champagne`
- `text-champagne-foreground`
- `font-display`
- `font-sans`

**GSAP**

- Planned centralized module: `virtual-ai-tryon/lib/gsap.ts`
- Exports: `gsap`, `ScrollTrigger`, `useGSAP`
- Required dependencies: `gsap`, `@gsap/react`
- Hero entrance: `y: 24 → 0`, opacity `0 → 1`, duration `0.8s`, ease `power3.out`.
- Outfit transition: `400ms` crossfade.
- Respect `prefers-reduced-motion`.

**Existing Try-On Component Class Contracts**
Preserve existing class names and component props until their replacements are implemented and verified:

- `TryOnSourceSection`
- `TryOnProductPanel`
- `TryOnResultSection`
- `TryOnRecentHistory`
- Existing `.try-on-container` and related selectors in `TryOn.css`.

**Critical Existing API and State Logic — DO NOT BREAK**

- User photo upload: `POST /api/upload/user-photo`
- AI generation: `POST /api/tryon`
- Try-on history: `POST /api/tryon-history`
- Generation payload:
  - `personImageUrl`
  - `garmentImageUrl`
  - `garmentCategory`
  - `garmentDescription`
- Preserve `getAuthToken()`, `getAuthHeaders()`, `normalizeImageUrl()`, Cloudinary image URLs, and existing local history handling.
- Preserve personal-photo and virtual-model modes, model selection, product/color/size selection, retry, reset, download, and history selection.
- Do not replace actual backend AI generation with mock or frontend-only behavior.

**Working Rules**

- Update one component per message.
- Inspect existing source before changing it.
- Preserve existing folder structure and working functionality.
- Use dedicated CSS files rather than inline styles.
- Provide complete file contents and exact paths.
- Test each step before starting the next one.
