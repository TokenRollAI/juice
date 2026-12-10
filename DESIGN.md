# Juice UI — Design Constitution (`DESIGN.md`)

> Single source of truth for **@tokenroll/juice**, **@tokenroll/juice-vue**, and **juice.tokenroll.ai**.
> Every primitive, interactive block, CSS token, Motion spring, and showcase page MUST conform to this document.

---

## 1. Design Soul: Porcelain + Electric Juice

Juice UI is a modern, tactile, lively component system inspired by crisp hardware craft (Teenage Engineering / Nothing / Linear / Family) — never dated muddy beige, never cold generic SaaS, never purple AI slop.

- **Light Mode (Crisp Porcelain)**: Clean porcelain canvas (`#f6f6f4`), matte stage mat (`#eeeeeb`), pure white cards (`#ffffff`), razor-crisp ink (`#0f0f0e`), and one vibrant spark — **Electric Juice** (`#ff5a1f`, paired with `#0f0f0e` dark ink for APCA Lc ~78 contrast).
- **Dark & Solid Modes (Neutral Obsidian + Rim Light)**: Neutral dark surface ladder (`#0c0c0b` bg → `#141413` canvas → `#1b1b1a` card → `#242423` raised popover) with crisp bone ink (`#f3f3f0`), luminous tangerine (`#ff6a2e`), and a 1px top rim light (`inset 0 1px 0 rgb(255 255 255 / 0.07)`). Solid hardware slabs use `#161615` (dark+solid `#252524`).
- **Vibrant Accent Palette (Unified Perceptual Band L 0.62–0.72)**:
  - **Juice** `#ff5a1f` (dark `#ff6a2e`, on-signal `#0f0f0e`)
  - **Cobalt** `#3d63ff` (dark `#6484ff`, on-signal `#ffffff`)
  - **Lime** `#2fbf5b` (dark `#45d472`, on-signal `#0f0f0e`)
  - **Berry** `#ff3d7a` (dark `#ff6395`, on-signal `#ffffff`)
- **Live Controls Carry Color (`--juice-control-active`)**: Active switches, checked checkboxes, radio dots, slider fills, and active tab underlines default to `--juice-control-active: var(--juice-signal)` so live interactive states spark across a 90%+ neutral surface (overridable back to ink by any host).

---

## 2. Two-Variable `oklab` Tonal Ramp & Crisp Elevation

Every surface and ink step derives perceptually from `--fill-on` (ink) and `--fill-slab` (surface) via **`color-mix(in oklab, ...)`** (zero `in srgb` muddy mid-tones).

| Token | Light Stop | Dark / Solid Step-Up | Semantic Role |
| :--- | :---: | :---: | :--- |
| `--juice-w4` | `3.5%` | `4.5%` | Subtle recessed well, hover tint |
| `--juice-w6` | `5%` | `7%` | Inner tracks, inputs, quiet pills |
| `--juice-w12` | `10%` | `14%` | Hover fills, secondary buttons, tracks |
| `--juice-w20` | `18%` | `23%` | Pressed states, strong dividers |
| `--juice-edge` | `9.5%` | `10%` | Hairline outer ring / separator |
| `--juice-faint` | `40%` | `44%` | Placeholders, tick marks, quiet metadata (≥12px) |
| `--juice-mute` | `58%` | `64%` | Secondary captions, timestamps, icons |
| `--juice-soft` | `76%` | `86%` | Supporting body text, default controls |
| `--fill-on` | `100%` | `100%` | Primary ink & inverted control fills |

### Elevation & Surface Craft
- **Layered Contact Shadows**:
  - Light `.j-slab`: `inset 0 1px 0 rgb(255 255 255 / 0.9), 0 0 0 1px rgb(15 15 14 / 0.075), 0 1px 1px rgb(15 15 14 / 0.04), 0 2px 4px -1px rgb(15 15 14 / 0.04), 0 8px 16px -8px rgb(15 15 14 / 0.08)`
  - Dark `.j-slab`: `inset 0 1px 0 rgb(255 255 255 / 0.07), 0 0 0 1px rgb(255 255 255 / 0.08), 0 1px 2px rgb(0 0 0 / 0.5), 0 12px 24px -12px rgb(0 0 0 / 0.7)`
  - Floating surfaces (`.j-floating-pop`): `--juice-shadow-pop` on `--juice-raised` surface with local ramp re-derivation.
- **Crisp Pills & Flat Wells**: Raised segmented pills (`.j-seg-btn[data-active]`, `.j-morph-pill`) use a white top rim (`--juice-shadow-pill`), never inverted dark top borders. Wells use flat crisp `inset 0 0 0 1px rgb(15 15 14 / 0.06)`.
- **Zero 2014 Button Gradients**: Flat fills with subtle 1px top highlight and soft contact edge (`inset 0 -1px 0 rgb(0 0 0 / 0.12)`). Loading buttons stay opacity 1 with legible labels and spinners.

---

## 3. Mathematical Concentric Geometry

Nested corners MUST obey **`R_inner = R_outer - padding`**:
- Outer `.j-slab` (`20px`) + `6px` padding → `--juice-r-inner` (`14px`)
- Card panels (`20px`) + `8px` padding → `--juice-r-inner-card` (`12px`)
- Control cards (`20px`) + `10px` padding → `--juice-r-control` (`10px`)
- Nested sub-controls → `--juice-r-sm` (`8px`)
- Floating popovers (`16px`) + `6px` padding → `10px` items

---

## 4. Typography & Optical Discipline (2 Fonts Max)

- **UI & Display**: `Inter` with `font-feature-settings: "cv11", "ss01", "ss03", "calt"` — no secondary display sans or editorial serif.
- **Code & Technical Readouts**: `JetBrains Mono` reserved strictly for code, install commands, shortcuts, and technical values.
- **Tabular Numerals Everywhere**: Apply `font-variant-numeric: tabular-nums` (or accessible `<RollingNumber />` with `aria-hidden` digit stacks) on every dynamic number.
- **Zero Layout Shift**: Reserve widths on tabs, segmented pills, copy toggles, and stateful action buttons.

---

## 5. Built-In Zero-Wrapper Silent Motion Physics

Motion is the primary tactile feedback channel across all **108 blocks** and **200+ primitives** — every control must feel alive, responsive, and unmistakable in total silence.

- **Zero-Wrapper Out-of-the-Box**: React UI entrypoints (`.`, `/primitives`, `/blocks`) include an internal lightweight `m` + `<LazyMotion features={domMax}>` runtime so ordinary `import { Button, Switch, Dialog, Tabs } from '@tokenroll/juice'` delivers full spring physics with **zero `<JuiceMotionProvider>` required**. `@tokenroll/juice/core`, `/sound`, and all CSS entrypoints remain 100% free of `motion/react`.
- **Policy Precedence**:
  1. Ancestor or local `<JuiceProvider animate={false}>` (nested providers inherit ancestor `animate={false}`).
  2. Host `<MotionConfig reducedMotion="always">` (never downgraded by `JuiceMotionProvider`) or OS `prefers-reduced-motion: reduce` (SSR-safe `useSyncExternalStore`).
  3. Full spring physics otherwise.
- **Calibrated `JUICE_SPRINGS`** (tuned for silky, natural deceleration without robotic stiffness):
  - `snappy`: `stiffness: 320, damping: 27, mass: 0.9` — button releases, icon swaps, toggles
  - `tactile`: `stiffness: 260, damping: 25, mass: 0.95` — buttery switch thumbs, shared `layoutId` pills, tabs
  - `fluid`: `stiffness: 190, damping: 25, mass: 1.0` — liquid accordions, list reflows, wizard/carousel slides
  - `sheet`: `stiffness: 220, damping: 27, mass: 0.96` — gentle dialogs, sheets, popovers, menus (zero overshoot)
  - `bouncy`: `stiffness: 280, damping: 20, mass: 0.9` — cushioned organic bounce (rating stars, orbs)
  - `instant`: `{ duration: 0 }` — immediate jump (never falls into a spring)
- **Single-Layer Property Ownership**: Components using Motion press set `data-motion-press="true"` so CSS handles instant `:active` shading (<4ms) while Motion owns the spring scale/release (zero double-compression). Never use `AnimatePresence mode="wait"` on interactive views.

---

## 6. Tailwind v4 / shadcn Integration & Optional Sound

- **One-Line CSS Setup**: `@import "@tokenroll/juice/tailwind.css";` wraps tokens + shadcn semantic variable bridge in `@layer theme` and scoped component styles in `@layer components` — zero host font/color pollution and zero specificity clashes.
- **Anti-Slop Guardrails**: No purple gradients, no dot-grid backgrounds, no card-in-card border stacking, no cliché names (`Sarah Chen`, `Marcus Chen`, fictional AI model numbers), no decorative sparkles.
- **Optional Sound Appendix (`@tokenroll/juice/sound`)**: Procedural Web Audio is strictly opt-in (`defaultSound={false}`) and isolated under `@tokenroll/juice/sound`. Neither the showcase site nor default component interactions require or advertise sound.
