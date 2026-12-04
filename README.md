# dsh-redline

English · [Português (Brasil)](README.pt-BR.md) · [简体中文](README.zh-CN.md) · [Русский](README.ru.md)

[![npm](https://img.shields.io/npm/v/dsh-redline)](https://www.npmjs.com/package/dsh-redline) [![downloads](https://img.shields.io/npm/dm/dsh-redline)](https://www.npmjs.com/package/dsh-redline) [![license](https://img.shields.io/github/license/klaus-2/dsh-redline)](LICENSE) [![release](https://img.shields.io/github/v/release/klaus-2/dsh-redline)](https://github.com/klaus-2/dsh-redline/releases) [![discussions](https://img.shields.io/github/discussions/klaus-2/dsh-redline)](https://github.com/klaus-2/dsh-redline/discussions)

**Point at any element on the page. Your agent fixes the code.**

`dsh-redline` (**Redline Atelier**) is a precision visual feedback and design-review plugin for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) — combining Figma-grade spatial inspection, live CSS editing, vector annotation, and accessibility auditing in a zero-dependency browser overlay whose structured context goes straight to your coding agent.

```bash
dsh plugin --profile web add dsh-redline
```

---

## Why this exists

Describing a UI bug in prose loses the pointer. *"The button in the middle section looks off"* forces your agent to guess which component, state, or token you mean. Redline pins your feedback directly to the live DOM node — bundling CSS selector, component hint, role, text, cropped before/after screenshot, live CSS diffs, and vector callouts into one structured payload the agent can apply immediately.

## Product tour

![Redline demo preview](docs/assets/demo.gif)

<sub>[Watch full 720p HD promo video (MP4)](docs/assets/promo.mp4)</sub>

An interactive **Hyperframes Product Tour** also opens on first launch (and can be replayed anytime from **Settings → Product Tour**) with live, animated previews of all four workflows:

1. **Pin & Annotate (`C`)** — Lock onto any live DOM element with the optical corner-bracket reticle, type or voice-dictate feedback, paste reference images, and attach 2× cropped screenshots.
2. **Style Workbench & Box-Model Studio (`V`)** — Edit colors (with design-token suggestions and eyedropper), typography, borders, shadows, and transforms live on the page; **drag directly on Margin and Padding fields** to scrub pixel values in real time with full Undo/Redo and exact `before → after` CSS diffs.
3. **Live A11y Audit (`A`) & Vector Draw Studio (`D`)** — Audit WCAG contrast, missing `alt`, accessible names, touch targets, and horizontal overflow, then click **Fix & Pin** to apply contrast fixes **live on the page** immediately. Or press **`D`** to draw 3-point adjustable curved arrows, lines, rectangles, ellipses, step badges, freehand ink, and direct on-canvas text.
4. **Magnetic Floating Docks & Pin Ledger (`L`)** — Drag either the **Main Dock** or the **Draw Studio bar** with frosted landing-slot previews to snap magnetically to any of 6 viewport anchors (`top-left`, `top-center`, `top-right`, `bottom-left`, `bottom-center`, `bottom-right`), synced with plugin settings. Review, focus, filter, and dispatch every pin in the **Pin Ledger**.

## What the agent receives

For each pin, one structured block attached to your next chat turn:

- `Target` — tag, ARIA role, accessible label, and dimensions
- `Target selector` — resilient CSS path back to the DOM node
- `Target text` / `Component` — content and React/framework component hints
- `Screenshot (cropped around the target)` — composited JPEG crop (plus before/after crops on style diffs)
- `Comment` — your feedback, template, or dictated note
- `Requested visual changes` — live CSS adjustments as `prop: before → after` plus a copyable `Requested CSS:` patch
- `Requested text change` — inline text edits applied in the Style Workbench

## Key Features

### Spatial Inspection & Pinning
- **Optical Reticle & Loupe HUD**: Corner-bracket hover highlight showing selector, framework component name, live `W × H px`, and computed font size.
- **Optical Box-Model Ruler (`R`) & Alt Distance Meter**: Inspect margin, padding, and flex/grid gaps on hover; hold `Alt` to measure pixel gaps between any two elements.
- **Multi-Element Grouping (`G`)**: Collect multiple nodes into a single grouped feedback note.
- **Pin Inspector & Ledger (`L`)**: Filter open/resolved pins, edit comments in place, duplicate pins, toggle Focus Spotlight, copy CSS selectors/patches, inspect natural vs. rendered image telemetry, and re-anchor stale pins via drag or ancestor trail.
- **Reference Images & Voice Dictation**: Paste screenshots (auto-scaled JPEG) directly into the composer, use one-click comment templates, or dictate via Web Speech API.
- **Responsive Viewport Presets**: Constrain preview width to Mobile (`375px`), Tablet (`768px`), Laptop (`1280px`), Desktop (`1440px`), or custom widths (`200–4000px`).

### Live Style Workbench & Box-Model Studio
- **Interactive Box-Model Studio**: Click to type or **drag horizontally** on Margin/Padding values to scrub pixels live, with link-all-sides toggles and `px`/`rem` switching.
- **Design-Token Awareness**: Surfaces matching page `var(--token)` variables while editing colors and spacing.
- **Visual, Layout & Type/FX Tabs**: Color pickers with eyedropper, border & radius, shadow builder, flex/grid layout controls, typography alignment, and transform FX with per-row reset and `Ctrl+Z` / `Ctrl+Shift+Z` history.
- **Pseudo-State Preview**: Emulate `:hover`, `:focus`, and `:active` states while inspecting without stealing real focus.

### Live A11y & Overflow Audit
- **Whole-Page & Per-Pin Checks**: Audits WCAG AA text contrast, missing image `alt`, missing accessible names, undersized touch targets (`< 24×24px`), and horizontal overflow.
- **Live Fix & Pin**: Preview and apply contrast or alt-text fixes directly onto live DOM elements while automatically creating an attributed Redline pin for the agent.

### Vector Draw Studio
- **Grouped Geometric Primitives**: Select/adjust points, Freehand Brush, grouped Shapes menu (Line, 3-point curved Arrow, Rectangle, Ellipse, Numbered Step badge), direct on-canvas Text input, and Eraser.
- **3-Point Adjustable Vectors**: Select any arrow, line, or shape to drag its start, midpoint curve handle, or endpoint; hold `Shift` for 15° angle snapping.
- **Magnetic 6-Slot Dock**: Drag the Draw Studio bar to any of the 6 screen slots with frosted drop previews — persisted and synchronized with Plugin Settings.

### Themes, Docking & 8-Language Localization
- **3 Built-In Studio Themes**: **Obsidian Studio** (Dark), **Alabaster Paper** (Light), and **High Contrast AAA** — switchable from the dock or plugin settings.
- **Dual Magnetic 6-Slot Docks**: Both the Main Dock and Draw Studio bar snap smoothly to `top-left`, `top-center`, `top-right`, `bottom-left`, `bottom-center`, or `bottom-right` (double-click grip to recenter).
- **8 Full UI Languages**: Automatically follows your app/browser locale or lets you choose manually in Settings:
  - English (`en`)
  - Português (Brasil) (`pt`)
  - Español (`es`)
  - Français (`fr`)
  - Deutsch (`de`)
  - 日本語 (`ja`)
  - 简体中文 (`zh`)
  - Русский (`ru`)

## Install

```bash
dsh plugin --profile web add dsh-redline
dsh web
```

For a private or local checkout:

```bash
dsh plugin --profile web add git+https://github.com/klaus-2/dsh-redline.git
dsh plugin --profile web add ./dsh-redline
```

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `C` | **Comment mode** — click any element to drop a numbered pin |
| `V` | **Style Workbench** — inspect Box Model, design tokens & edit CSS live |
| `D` | **Draw Studio** — open vector annotation canvas & magnetic draw bar |
| `G` | **Group mode** — select multiple elements and annotate together |
| `R` | **Optical Ruler** — toggle live Margin / Padding / Flex Gap overlay |
| `A` | **A11y & Overflow Audit** — scan page & apply live contrast/alt fixes |
| `L` | **Pin Ledger** — open the filterable drawer of all pins |
| `H` | **Show / hide pins** — toggle pin markers while keeping the dock visible |
| `Alt` (hold) | **Distance meter** — measure pixel gaps between hovered elements |
| `Esc` | Cancel current mode, close active drawer/popover, or exit Draw Studio |
| `Enter` / `Ctrl+Enter` | Save note in the composer or pin inspector |
| `Ctrl+Z` / `Ctrl+Shift+Z` | Undo / Redo inside Style Workbench or Draw Studio |

Mode shortcuts (`Comment`, `Adjust`, `Draw`, `Hide Pins`) can be customized in **Plugin Settings** and support exact modifier combinations (e.g., `Ctrl+Shift+A`) as well as non-Latin physical keyboard layouts.

## Configuration

Open **Redline Settings** in DeepSeek Harness (or `/settings.html` in the standalone demo) to configure:

- **Language & Appearance**: UI language (`Auto` + 8 languages) and theme (`Obsidian Studio`, `Alabaster Paper`, `High Contrast AAA`).
- **Docking**: Independent 6-slot magnetic positions for both the **Main Toolbar** and **Drawing Toolbar**, plus collapsed grip mode.
- **Shortcuts**: Custom keybindings with browser-reserved key protection and duplicate detection.
- **Capture & Audit**: Screenshot attachment toggle, context padding (`px`), capture quality (`Light` / `Standard` / `High`), capture timeout, and A11y audit element limit (`50–2000`).
- **Comment Templates & Tour**: Manage custom one-click composer templates and replay the interactive Product Tour.

All settings persist in `~/.dsh/redline/settings.json` (or `localStorage` in the standalone demo) and sync live with the injected overlay.

## Security Notes

- The loopback server binds strictly to `127.0.0.1` (default port `47477`, scanning the next 20 ports if busy) and validates `Host` headers so remote origins cannot reach it.
- Private routes require a per-instance secret stored in `~/.dsh/profiles/<profile>/dsh-redline/instance.secret` (mode `0600`) that is never exposed to the page.
- The page overlay communicates solely through a restricted origin-checked message bridge (`/.lr/bridge`) for annotations, sketches, and minimal display state — never exposing cookies, agent telemetry, or host secrets.

## Architecture & Development

No third-party runtime dependencies are required — everything runs on plain Node.js (`>=20`).

```text
src/overlay/
├── index.js              # Overlay entry point, bridge hydration & actions
├── core/                 # Pure logic: store, i18n, dom, geometry, css-engine,
│                         # color-a11y, draw-engine, capture, hotkeys, core.test.mjs
├── ui/                   # Modular UI: magnetic-dock, dock, draw-studio, reticle,
│                         # composer, style-inspector, audit-drawer, pins,
│                         # pin-inspector, pin-ledger, tour-toasts, icons
└── styles/
    └── redline.css       # Shadow-DOM design system (Obsidian / Alabaster / AAA)
locale/                   # 8 synchronized locale bundles (en, pt-BR, es, fr, de, ja, zh-CN, ru)
lib/
├── index.js              # Loopback proxy, bridge & settings persistence
├── client.js             # DeepSeek Harness settings UI & chat card plugin
└── overlay.js            # Generated IIFE bundle (built via build-overlay.mjs)
docs/demo/                # Standalone demo playground (/) & settings preview (/settings.html)
```

### Commands

```bash
npm run build           # Compile src/overlay/* + redline.css + 8 locales → lib/overlay.js
npm run dev             # Run standalone demo & settings server on http://localhost:3000
npm test                # Run unit tests & guest-injection verification
npm run lint            # Syntax-check server, host, client, bridge, and overlay bundle
npm run smoke           # End-to-end proxy, capture & annotation intake smoke test
npm run regression      # Full host, client, and package regression suite
```

> **Note:** `lib/overlay.js` is generated by `build-overlay.mjs` — edit files under `src/overlay/` and `locale/` and run `npm run build` rather than editing `lib/overlay.js` directly.

## Credits

### Contains code from

- **[tencil](https://tencil.dev/)** — legacy overlay design reference (`tencil-overlay.css`, Copyright 2026 Pixel Perfect Agency, Apache-2.0). Full notice: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
- **[html2canvas](https://html2canvas.hertzen.com/)** — `vendor/html2canvas.min.js` (v1.4.1, Copyright 2022 Niklas von Hertzen, MIT) for zero-dependency screenshot crops. Full notice: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

### Inspired by

- **[dsh-web-review](https://github.com/CanglongCl/dsh-web-review)** — the annotation delivery loop attaching feedback to the agent's next turn.
- **[dsh-annotate](https://github.com/BrambleXu/dsh-annotate)** — structured browser-context payloads and update-check patterns.

## License

[MIT](LICENSE)
