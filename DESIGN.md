# DESIGN.md - File Burger

## Context (from discovery)

- Artifact type: Composite web utility (tool-first landing workbench + live peer-to-peer transfer dashboard)
- Positioning: Technical, utilitarian, direct
- Audience: Anyone sending or receiving files directly between browsers without accounts or cloud uploads
- Primary action: Drop or pick files to generate a peer-to-peer transfer link (or enter a transfer code to receive)
- Adjectives: Tactile, direct, verifiable, unhurried, honest
- Visual word translations:
  - Tactile -> 1px structural hairlines, 6px crisp panel corners, perforated ticket-divider rule
  - Direct -> Primary workbench above the fold on `/`, zero SaaS marketing funnel bloat
  - Verifiable -> Tabular monospace telemetry (`IBM Plex Mono`), explicit path badge (`Direct P2P` vs `Relayed`), SHA-256 verification status
  - Unhurried -> Flat paper/carbon surfaces, zero pulse/shimmer/glow animations
  - Honest -> Separate Signal vs Data path diagram showing exact metadata boundary
- Aesthetic essence (3 words): Tactile Swiss Utility
- Single-minded proposition: Browser-to-browser file transfer with verifiable architecture and zero upload intermediary
- References:
  - Admire: Linear (1px hairline discipline, tabular telemetry), Teenage Engineering manuals (diagrammatic clarity, flat accent discipline), diner order tickets (numbered manifest + stub)
  - Avoid: SaaS Bento feature grids, gradient-clipped headlines, ambient radial blobs, blurred glass headers, nested rounded-2xl cards
- Mode: Light and Dark (both intentionally designed, not inverted) | Density: Balanced-dense

## Aesthetic

- Direction: Tactile Swiss Utility / Order Ticket
- Defining trait: Flat `1px` border-divided ledger panels with `6px` corners and zero drop shadows or ambient glows
- Signature move: The **Transfer Ticket** — a hairline-framed header stub (`XXXX-XXXX` code, inline QR toggle/panel, live relative TTL) joined by a dashed ticket-perforation rule to the file manifest and live telemetry strip

## Typography

- Display: `Bricolage Grotesque` (variable, local `.woff2`) | source: Fontsource / Google Fonts | license: OFL-1.1
- Body: `IBM Plex Sans` (400, 500, 600, local `.woff2`) | source: Fontsource | license: OFL-1.1
- Mono: `IBM Plex Mono` (400, 500, 600, local `.woff2`) | source: Fontsource | license: OFL-1.1
- Scale: ratio 1.25 (Major Third), base 16px
  | Step | Size | Line height | Tracking | Use |
  | --- | --- | --- | --- | --- |
  | Hero / H1 | 36px–44px (`clamp(2.25rem, 4vw, 2.75rem)`) | 1.1 | -0.02em | Landing and page titles |
  | H2 | 24px–28px | 1.2 | -0.015em | Section headings |
  | H3 | 18px | 1.3 | -0.01em | Panel headers |
  | Body | 16px | 1.6 | 0 | Primary copy |
  | Small / UI | 14px | 1.5 | 0 | Controls, list rows, descriptions |
  | Caption / Meta | 12px | 1.4 | 0.01em | Telemetry labels, timestamps |
- Measure: 62ch max on prose | Tabular numerals (`tabular-nums`) on all sizes, speeds, ETAs, percentages, and room codes

## Color

- Strategy: Cool-neutral newsprint paper (light) and carbon slate (dark) paired with a single Signal Vermilion accent (`oklch(0.545 0.19 35)`), avoiding indigo/purple SaaS clichés and warm-beige Claude-tell palettes
- Distribution: 60% neutral canvas / 30% ink & 1px rules / 10% vermilion accent
- Light mode palette (role -> OKLCH | hex):
  - `bg`: `oklch(0.968 0.004 110)` | `#f4f5f2`
  - `surface`: `oklch(1 0 0)` | `#ffffff`
  - `muted`: `oklch(0.935 0.006 110)` | `#eaece6`
  - `fg`: `oklch(0.19 0.006 120)` | `#141513`
  - `muted-fg`: `oklch(0.45 0.008 120)` | `#565a52`
  - `border`: `oklch(0.865 0.008 110)` | `#d4d7cd`
  - `accent`: `oklch(0.545 0.19 35)` | `#c84308`
  - `accent-strong`: `oklch(0.48 0.185 34)` | `#a93605`
  - `accent-fg`: `oklch(0.99 0 0)` | `#ffffff`
  - `success`: `oklch(0.51 0.125 162)` | `#0e7a53`
  - `warning`: `oklch(0.53 0.135 65)` | `#a35700`
  - `danger`: `oklch(0.54 0.195 25)` | `#c92a2a`
- Dark mode overrides (elevation via lightness, desaturated accent):
  - `bg`: `oklch(0.175 0.006 120)` | `#121311`
  - `surface`: `oklch(0.215 0.007 120)` | `#191b18`
  - `muted`: `oklch(0.26 0.008 120)` | `#222520`
  - `fg`: `oklch(0.945 0.006 110)` | `#edefe8`
  - `muted-fg`: `oklch(0.69 0.009 120)` | `#9ba095`
  - `border`: `oklch(0.32 0.008 120)` | `#30342d`
  - `accent`: `oklch(0.71 0.165 40)` | `#f47b3e`
  - `accent-strong`: `oklch(0.76 0.155 42)` | `#fa925c`
  - `accent-fg`: `oklch(0.16 0.01 40)` | `#16120f`
  - `success`: `oklch(0.78 0.135 160)` | `#3dd698`
  - `warning`: `oklch(0.81 0.14 78)` | `#f5b749`
  - `danger`: `oklch(0.70 0.16 22)` | `#f26d6d`

## Spacing, radius, shadow

- Spacing base: 4px (`gap-2` within groups, `py-12`/`py-16` between major sections)
- Radius: Strictly 2 values — `6px` (`--radius-sm` / `rounded-md`) for containers/inputs/buttons and `9999px` (`rounded-full`) solely for status chips and toggle switches
- Shadow approach: Defined `1px` edges only; zero decorative drop shadows, zero blur/glass overlays (`backdrop-blur` removed except modal scrim dimming)

## Layout and composition

- Grid: 12-column / asymmetric workbench split (`lg:grid-cols-[1.1fr_1.2fr]`) on `/`; focused `max-w-3xl` ticket column on `/send`, `/send/[id]`, `/receive/[id]`, and documentation pages
- Spacing rhythm: Tight inside ticket groups (`p-4`–`p-5`, `divide-y`), generous outer breathing room
- Signature layout move: Tool-first split hero on `/` pairing transfer intent + `"Receive by code"` entry directly beside the live dropzone, followed by a 1px Signal-vs-Data architecture diagram and a ruled specification ledger (no card grids)

## Components and states

- Button hierarchy: Primary solid accent, Secondary muted surface, Outline 1px hairline, Ghost text; explicit hover, active (`translate-y-px`), focus-visible ring, disabled, and loading spinner states
- Inputs: Visible `<label>`s, `spellCheck={false}` and `autoComplete="off"` on codes/passwords, inline error messages with `role="alert"`
- Overlays: `Dialog` with `overscroll-behavior: contain`, focus trap, Escape/backdrop close, zero glass blur
- Focus ring: `2px` solid `--accent` with `2px` offset via `:focus-visible`

## Motion

- Duration scale: `120ms` fast / `180ms` normal (`cubic-bezier(0.23, 1, 0.32, 1)`)
- What animates: Only `transform`, `opacity`, `border-color`, `background-color`, and progress width; zero scroll-triggered fade-up entrances (`whileInView`), zero `.breathe` pulsing logos, zero `.progress-shimmer` sweeps
- Reduced motion: Honored globally via `@media (prefers-reduced-motion: reduce)`

## Iconography

- Set: `lucide-react` (consistent 1.75–2px stroke) paired with a flat two-tone `BurgerMark` SVG (no linear gradients)
- No decorative emojis (`🍔`) or `<Rocket />` clichés in primary UI chrome

## Slop audit

- Date: 2026-12-18 | Result: Pass (verified via source audit, TypeScript, ESLint, Next.js build, and Playwright desktop/mobile E2E)
- Notes:
  - Replaced Inter with bundled local `Bricolage Grotesque` (display) + `IBM Plex Sans` (body) + `IBM Plex Mono` (tabular telemetry/codes).
  - Removed `.ambient-glow`, `.glass-panel`, `.progress-shimmer`, `.breathe`, gradient H1 text, `rounded-2xl` card grids, `<Rocket />`, emoji icons, and `framer-motion` scroll reveals.
  - Replaced 4 SaaS feature/FAQ card grids on `/` with a tool-first split workbench (dropzone + receive-by-code entry), Signal-vs-Data architecture split, and ruled capability/FAQ ledger.
  - Fixed receiver copy bug (`"Serving your files…"` -> `"Receiving files…"`), made `Send files` header link keyboard-focusable, exposed mobile nav links, and moved desktop QR inline inside the sender ticket stub.

## Changelog

- 2026-12-18: Second pass with impeccable, unslop, and taste-skill — replaced uppercase stub eyebrows and `01/02` section numbers, added role-accurate receiver phase badge (`Receiving…`), added live ticket expiry countdown and queue clear action, refined dark disabled button contrast, added hero live P2P route schematic, and resolved `measure align` 3.5–4px grid offsets.
- 2026-12-18: Initial Tactile Swiss Utility / Order Ticket design system and full UI/UX overhaul.
