# Fidddle Design System Specification — "Cool Crisp Paper & Mist"

> **Binding Visual & Engineering Contract for `e-sign-app/`**  
> All UI surfaces, tokens, motion curves, typography, and responsive interactions inside Fidddle MUST adhere to this specification and mirror the `--fid-*` tokens defined in `src/app/globals.css`.

---

## 1. Core Visual Laws

### 1.1 Cool Paper-on-Mist Elevation (Light-First Default)
Fidddle is a calm, tactile, light-first document signing studio built on **Cool Paper-on-Mist Elevation**:
- **Cool Crisp Mist Canvas (`--fid-bg: #F8F9FC`):** Global desk background behind landing and drafting stages.
- **Crisp Pure White Paper (`--fid-surface: #FFFFFF`):** Elevated cards, active PDF page sheets, modals, and floating action pills.
- **Recessed Cool Mist Stage (`--fid-tile: #F4F5FA`):** Interactive dropzones, recessed container stages, and secondary panels.
- **Recessed Link/Hash Well (`--fid-well: #EEF0F7`):** Recessed link/hash boxes, input wells, and subtle paper hover fills.
- **Recessed Track (`--fid-track: #EAEBF3`):** Segmented control tracks, thumbnail rail tracks, and progress wells.
- **Frosted Light Glass Overlays (`--fid-glass: rgba(255, 255, 255, 0.90)`):** Floating popovers, toasts, and translucent headers paired with `backdrop-filter: blur(20px)`.
- **Separation Without Heavy Borders:** Never use harsh flat dark borders or dark-mode-only styling. Separate surfaces through subtle luminance shifts, hairline strokes (`1px solid rgba(17, 19, 24, 0.08)`), soft paper elevation shadows (`0 1px 2px rgba(17, 19, 24, 0.04), 0 8px 24px -6px rgba(17, 19, 24, 0.06)`), and crisp top specular highlights (`inset 0 1px 0 rgba(255, 255, 255, 0.95)`).

### 1.2 90/10 Ink Discipline
- At least **90%** of every viewport remains cool mist, crisp paper white, and deep carbon ink:
  - Primary Ink: `#111318` (`--fid-ink`)
  - Secondary Ink: `rgba(17, 19, 24, 0.68)` (`--fid-ink-secondary`)
  - Muted Ink: `rgba(17, 19, 24, 0.48)` (`--fid-ink-muted`)
- **Primary Default CTA:** Deep Carbon Ink (`#111318` fill, `#FFFFFF` text, subtle hover `#1E222B`).
- **Single Surgical Brand Accent — Archival Seal Cobalt:**
  - `--fid-accent: #1D4ED8`
  - `--fid-accent-hover: #1E40AF`
  - `--fid-accent-tint: rgba(29, 78, 216, 0.09)`
  - Reserved strictly for: active field-placement cues, active field borders/selection rings, keyboard focus rings, and **at most one** focal confirm/seal CTA per screen (`Send & Get Link` in Sender Studio; `Finish & Seal Document` in Recipient Studio).

### 1.3 Semantic Status Isolation
Status badges are strictly isolated from the Cobalt brand accent:
| Status | Text Color | Surface Tint | Border |
| :--- | :--- | :--- | :--- |
| `signed` | `#15803D` | `rgba(21, 128, 61, 0.10)` | `rgba(21, 128, 61, 0.20)` |
| `pending` | `#B45309` | `rgba(180, 83, 9, 0.10)` | `rgba(180, 83, 9, 0.20)` |
| `revoked` | `#DC2626` | `rgba(220, 38, 38, 0.10)` | `rgba(220, 38, 38, 0.20)` |
| `draft` | `#64748B` | `rgba(100, 116, 139, 0.10)` | `rgba(100, 116, 139, 0.20)` |

### 1.4 Calm Editorial Typography
- **`AlkalineTest` (`--font-brand: var(--font-alkaline-test), Georgia, serif`):** Used strictly for the Fidddle script wordmark and editorial tagline.
- **`Geist` (`--font-geist-sans`):** Used for all UI headings, modal titles, field labels, and buttons. Headings and titles use **`font-medium` (`500`)** with tight tracking (`-0.015em` to `-0.02em`); avoid heavy `font-bold` (`700`) clutter on UI headers.
- **`Geist Mono` (`--font-geist-mono`):** Used with `font-variant-numeric: tabular-nums` for timestamps, zoom percentages (`100%`), page counters (`1 / 4`), field counts (`2 of 3`), and SHA-256 document fingerprints.

### 1.5 Concentric Geometry & Air
- **Outer Modal / Sheet Radius:** `24px` (`--fid-radius-modal`)
- **Nested Recessed Stage Tile Radius:** `18px` (`--fid-radius-tile`)
- **Input / List Row Radius:** `14px` (`--fid-radius-row`)
- **Buttons, Pills & Status Badges:** `9999px` (`--fid-radius-pill`)
- **Padding:** Generous breathing room — `20px` (`p-5`) on mobile viewports, `28px–36px` (`p-7 sm:p-9`) on desktop cards.
- **No Wireframe Dividers:** Avoid full-bleed edge-to-edge `1px` rules cutting across cards; group related elements inside inset cool mist tiles or separate with spacing.

### 1.6 Zero-Bounce Motion (`motion/react`)
- **Standard Easing Curve:** `cubic-bezier(0.22, 1, 0.36, 1)` (`FID_EASE = [0.22, 1, 0.36, 1]`).
- **Durations:**
  - `140ms` — micro-interactions (button press, copy checkmark, tooltip)
  - `240ms` — state transitions, segmented tabs (`layoutId`), field selection, toasts
  - `300ms` — modals, drawers, bottom sheets
- **Zero Springs / Zero Bounce:** Never use spring physics or overshoot keyframes.
- **Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)` and `<MotionConfig reducedMotion="user">`.

### 1.7 Adaptive Mobile-First Surfaces
- Desktop popovers and floating dialogs (`md:` and up) automatically adapt into full-width **bottom sheets** or full-bleed touch-optimized drawers on `< 768px` viewports with safe-area bottom padding.
- Minimum **`44px × 44px`** interactive hit targets for all buttons, close controls, and canvas drag/resize handles (using invisible padding wrappers on compact visual handles).
- Apply `touch-action: none` on all drawable signature canvases, draggable field overlays, and resize handles so touch gestures never hijack page scrolling.
- Never lock `body` with `overflow: hidden`. Allow natural vertical scrolling when content exceeds viewport height.

---

## 2. Canonical CSS Custom Properties (`--fid-*`)

These tokens are authoritative and mirrored verbatim in `src/app/globals.css`:

```css
:root {
  /* Surfaces */
  --fid-bg: #F8F9FC;
  --fid-surface: #FFFFFF;
  --fid-tile: #F4F5FA;
  --fid-well: #EEF0F7;
  --fid-track: #EAEBF3;
  --fid-glass: rgba(255, 255, 255, 0.90);

  /* Ink */
  --fid-ink: #111318;
  --fid-ink-secondary: rgba(17, 19, 24, 0.68);
  --fid-ink-muted: rgba(17, 19, 24, 0.48);

  /* Strokes & Elevation */
  --fid-hairline: rgba(17, 19, 24, 0.08);
  --fid-hairline-strong: rgba(17, 19, 24, 0.15);
  --fid-shadow-paper: 0 1px 2px rgba(17, 19, 24, 0.04), 0 8px 24px -6px rgba(17, 19, 24, 0.06);
  --fid-shadow-overlay: 0 4px 16px rgba(17, 19, 24, 0.08), 0 24px 48px -12px rgba(17, 19, 24, 0.14);
  --fid-specular: inset 0 1px 0 rgba(255, 255, 255, 0.95);

  /* Surgical Brand Accent — Archival Seal Cobalt */
  --fid-accent: #1D4ED8;
  --fid-accent-hover: #1E40AF;
  --fid-accent-tint: rgba(29, 78, 216, 0.09);

  /* Semantic Statuses */
  --fid-status-signed-ink: #15803D;
  --fid-status-signed-bg: rgba(21, 128, 61, 0.10);
  --fid-status-pending-ink: #B45309;
  --fid-status-pending-bg: rgba(180, 83, 9, 0.10);
  --fid-status-revoked-ink: #DC2626;
  --fid-status-revoked-bg: rgba(220, 38, 38, 0.10);
  --fid-status-draft-ink: #64748B;
  --fid-status-draft-bg: rgba(100, 116, 139, 0.10);

  /* Radii */
  --fid-radius-modal: 24px;
  --fid-radius-tile: 18px;
  --fid-radius-row: 14px;
  --fid-radius-pill: 9999px;

  /* Motion */
  --fid-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --fid-duration-micro: 140ms;
  --fid-duration-state: 240ms;
  --fid-duration-sheet: 300ms;
}
```

---

## 3. Component & Interaction Standards

1. **No Browser Dialogs:** `window.alert()` and `window.confirm()` are prohibited. All feedback uses `ToastProvider` pill toasts; destructive actions (`Revoke`, `Delete`, `Discard changes`) use inline two-step confirmation buttons.
2. **Iconography:** All interactive UI icons use `lucide-react` (`strokeWidth={1.75}`, `currentColor`) so contrast adapts automatically across paper, mist, carbon, and cobalt surfaces.
3. **PDF Rendering & Flattening:**
   - Local worker `/pdf.worker.min.mjs` only (no external CDN workers).
   - Canvas rendering scales by `window.devicePixelRatio` for Retina/mobile sharpness.
   - `SignatureCaptureModal` uses `ResizeObserver` + DPR-scaled backing canvas + quadratic Bezier stroke smoothing + `touch-action: none` so touch and mouse signatures align sub-pixel-accurately on all viewports.
4. **Zero-Login Workspace Privacy:**
   - Every browser receives an `httpOnly` `fiddle_workspace_id` cookie (`ownerId`) on document creation, isolating the Activity Hub cleanly without login friction.
