---
name: "人生董事会 · Life Committee"
description: "Chinese humanist curation and cognitive calibration platform with Day Curated Gallery (light) and Night Thought Salon (dark) modes, 3px architectural borders, 1px hairlines, and cinnabar seal accents."
---

# Design System: Life Committee (人生董事会)

Editorial curation & cognitive calibration platform helping people facing real-world decision bottlenecks find clear positioning, sharpen independent thinking, and explore high-half-life essays alongside AI-era insights.

## 1. Visual Theme & Atmosphere

- **Core Aesthetic**: **Day · Curated Gallery (昼 · 策展画廊)** and **Night · Thought Salon (夜 · 思想沙龙)** — an archival, humanist monograph aesthetic inspired by museum exhibition catalogs, Swiss editorial grids, and Chinese scholarly stone seals.
- **Surface Lightness & Density**:
  - **Light Mode (Day Gallery)**: Crisp warm-neutral gallery paper (`#fafafa`) paired with pure exhibition card surfaces (`#ffffff`) and subtle stone-paper insets (`#f1f1ee`). High breathing room, structural `1px` hairlines (`#e4e3de`), zero decorative drop shadows or noisy gradients.
  - **Dark Mode (Night Salon)**: Deep obsidian ink room (`#0d0d0f`) with layered charcoal panels (`#141417`, `#1b1b1f`), slightly looser body letter-spacing (`0.01em`), warm parchment typography (`#ecebe4`), and antique brass accents (`#d4a574`).
- **Design Restraint & Intent**:
  - No fake AI avatars, no gamified points/leaderboards, no glassmorphism bloat, no heavy shadows.
  - Every thinker carries either a high-contrast grayscale ink-treated portrait (`.portrait-ink`) or a deterministic geometric SVG seal (`Mark`) — circles for individuals, square chops for publications/institutions.
  - One signature ceremonial accent: **Cinnabar Seal Red (`#a62626`)** in Day / **Warm Brass (`#d4a574`)** in Night — reserved for primary cognitive calibration actions, active navigation underlines, and "Save to Board / 收藏入席" states.

## 2. Color Palette & Roles

### Primary Foundation
- **Gallery Paper (`#fafafa` light / `#0d0d0f` dark — `--bg`)**: Primary canvas background across all pages.
- **Exhibition Surface (`#ffffff` light / `#141417` dark — `--surface`)**: Elevated reading cards, modal dialogs, sticky header backdrop (`92%` opacity with `10px` blur), and dossier panels.
- **Archival Inset (`#f1f1ee` light / `#1b1b1f` dark — `--surface-2`)**: Quote hooks, mental-model pill backgrounds, metadata trays, and portrait framing mats (`--portrait-mat`).
- **Structural Hairline (`#e4e3de` light / `#26262b` dark — `--border`)**: Crisp `1px` architectural dividers between timeline rows, grid cells, and sections.
- **Interactive Border (`#767670` light / `#67655e` dark — `--control`)**: Input field outlines, ghost button borders, and hover-state card borders (`>= 3:1` non-text contrast).

### Accent & Interactive
- **Cinnabar Seal / Salon Brass (`#a62626` light / `#d4a574` dark — `--accent`)**: Primary CTA fills, active nav bottom indicators (`1.5px`), Saved/Collected seal badges, focus rings (`2px solid`), and key highlight badges.
- **Accent Foreground (`#ffffff` light / `#0d0d0f` dark — `--accent-fg`)**: Text and seal glyphs placed on `--accent` surfaces.
- **Accent Soft Wash (`--accent-soft`: `color-mix(in oklab, var(--accent) 10%, transparent)`)**: Subtle highlight background for active filter tags, dilemma focal highlights, and selected state banners.

### Typography & Text Hierarchy
- **Deep Ink / Warm Ivory (`#111110` light / `#ecebe4` dark — `--text`)**: Headlines, thinker names, article titles, primary reading copy.
- **Graphite / Muted Parchment (`#4a4a46` light / `#b0aea6` dark — `--text-2`)**: Descriptions, decision scenarios, secondary body text, inactive nav items.
- **Archival Slate / Ash (`#63635e` light / `#8e8c84` dark — `--text-3`)**: Catalog numbers (`NO.001`), dates (`YYYY-MM-DD`), reading time (`约 N 分钟`), breadcrumb separators, and metadata captions.

### Functional States
- **Moss Read / Completed (`#2f5e41` light / `#8fb996` dark — `--read`)**: "Read ✓" article toggle state, copy-success feedback banners, and verification badges.
- **Read Soft Wash (`--read-soft`: `color-mix(in oklab, var(--read) 12%, transparent)`)**: Background tint for read-status pills and success toast notices.
- **Undated / Notice Neutral**: Muted dashed border pill (`border-dashed border-border text-text-3`) for `date_status === "undated"` ("源站未标日期") so chronological gaps are transparent and honest.

```yaml
colors:
  light:
    bg: "#fafafa"
    on-bg: "#111110"
    surface: "#ffffff"
    on-surface: "#111110"
    surface-2: "#f1f1ee"
    on-surface-2: "#111110"
    border: "#e4e3de"
    control: "#767670"
    primary: "#a62626"
    on-primary: "#ffffff"
    accent: "#a62626"
    on-accent: "#ffffff"
    accent-soft: "#f6e9e9"
    on-accent-soft: "#7a1b1b"
    text: "#111110"
    text-2: "#4a4a46"
    text-3: "#63635e"
    read: "#2f5e41"
    on-read: "#ffffff"
    read-soft: "#e8efe9"
    on-read-soft: "#1f422c"
  dark:
    bg: "#0d0d0f"
    on-bg: "#ecebe4"
    surface: "#141417"
    on-surface: "#ecebe4"
    surface-2: "#1b1b1f"
    on-surface-2: "#ecebe4"
    border: "#26262b"
    control: "#67655e"
    primary: "#d4a574"
    on-primary: "#0d0d0f"
    accent: "#d4a574"
    on-accent: "#0d0d0f"
    accent-soft: "#211c19"
    on-accent-soft: "#e8c49e"
    text: "#ecebe4"
    text-2: "#b0aea6"
    text-3: "#8e8c84"
    read: "#8fb996"
    on-read: "#0d0d0f"
    read-soft: "#1a221d"
    on-read-soft: "#a6cca9"
```

## 3. Typography Rules

- **Primary UI & Reading Font Stack (`--font-sans`)**: `"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", "Microsoft YaHei", "Noto Sans SC", -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif` — clean humanist sans-serif optimized for high-density Chinese & bilingual Latin legibility without third-party font CDN latency.
- **Monospace Telemetry Stack (`--font-mono`)**: `ui-monospace, "SFMono-Regular", Menlo, Monaco, Consolas, monospace` with `font-variant-numeric: tabular-nums` (`.font-mono-num`) for all catalog IDs, publication dates, article counts, and reading durations.
- **Type Scale & Rhythm**:
  - **Hero Display (`.hero-title`)**: `clamp(2.1rem, 1.4rem + 2.6vw, 3.6rem)`, weight `600`, line-height `1.12`, letter-spacing `-0.03em`, `text-wrap: balance`.
  - **Page H1**: `1.875rem` (`30px`) to `2.25rem` (`36px`), weight `600`, tracking `-0.02em`, line-height `1.2`.
  - **Section H2**: `1.5rem` (`24px`) to `1.875rem` (`30px`), weight `600`, tracking `-0.015em`.
  - **Card / Article Title**: `1.05rem` (`16.8px`), weight `600`, line-height `1.38`.
  - **Body Copy (`.prose-copy`)**: `0.95rem–1rem` (`15.2px–16px`), weight `400`, line-height `1.75`, max-inline-size `62ch`, `text-wrap: pretty`.
  - **Micro Labels / Section Eyebrows**: `0.6875rem` (`11px`), monospace tabular, uppercase, letter-spacing `0.14em` to `0.16em`, color `--text-3`.

```yaml
typography:
  display-lg:
    fontFamily: "Noto Sans SC"
    fontSize: 48px
    fontWeight: 600
    lineHeight: 54px
    letterSpacing: -1.4px
  display-lg-mobile:
    fontFamily: "Noto Sans SC"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.9px
  headline-lg:
    fontFamily: "Noto Sans SC"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 44px
    letterSpacing: -0.7px
  headline-lg-mobile:
    fontFamily: "Noto Sans SC"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Noto Sans SC"
    fontSize: 26px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.4px
  title-lg:
    fontFamily: "Noto Sans SC"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Noto Sans SC"
    fontSize: 17px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  body-lg:
    fontFamily: "Noto Sans SC"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Noto Sans SC"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Noto Sans SC"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Noto Sans SC"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Noto Sans SC"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "IBM Plex Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 1.5px
  mono-md:
    fontFamily: "IBM Plex Mono"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "IBM Plex Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.5px
```

## 4. Component Stylings

- **Architectural Radius**: Crisp, paper-like corners everywhere — `--radius-arch: 3px` for cards, buttons, inputs, and badges; `2px` for micro tags; `--radius-dialog: 8px` exclusively for the `⌘K` Command Search modal.
- **Buttons**:
  - **Primary (`.btn-primary`)**: Solid `--accent` fill, `--accent-fg` text, `min-block-size: 40px` (`44px` touch target on mobile), `0.55rem 1.25rem` padding, `3px` radius, `scale(0.985)` press feedback.
  - **Ghost (`.btn-ghost`)**: Transparent fill, `1px solid var(--control)`, `--text` foreground, shifts to `--surface-2` on hover.
- **Cognitive Article Row / Timeline Card** *(Domain Component)*:
  - Strict reverse-chronological anchor: leading monospace date column (`YYYY-MM-DD` / `YYYY-MM` / `YYYY` or `源站未标日期` dashed badge) + estimated duration (`约 N 分钟`) + optional `"代表篇"` seal badge (for signature essays without breaking date order).
  - External reading title (`<a>` with `↗` indicator and underline offset `4px`), `ReadToggle` pill (`已读 ✓` / `标记已读`), `summary` (1–2 concise sentences), **Mental Models (`mental_models`)** horizontal capsule chips (`bg-surface-2`, prefix icon/dot), **Decision Scenarios (`decision_scenarios`)** callout lines ("适用场景：..."), and **Controlled Tags (`tags`)** + **Dilemma** links.
- **Dilemma Calibration Card** *(Domain Component)*:
  - Surface `--surface`, `1px solid var(--border)`, `3px` radius, hover shifts border to `--control` and title to `--accent`. Displays dilemma name, matching thinker count (`N 位`), real-world symptom example (`比如：...`), core mental model preview, and overlapping circular thinker `Mark` avatars.
- **Thinker Dossier Card (`MemberCard`)**:
  - Full-bleed ink portrait / geometric SVG seal plate header (`aspect-[4/3]` or `plate` mat), catalog number (`NO.xxx`), bilingual name, concise `role`, `quote_hook` excerpt, up to 2 dilemma tags, and compact `SaveButton` ("收藏" / "已收藏 ✓" with seal indicator).
- **Navigation & `⌘K` Command Search**:
  - Sticky top header (`56px` min-height) with auto-hide on downward scroll (`container-type: scroll-state`), `董` red/brass seal emblem, dynamic thinker index count (`INDEX {N}`), primary links (`探索`, `文章时间线`, `委员会`, `困境馆`, `Skill`, `关于`), `⌘K` search trigger, Day/Night theme toggle, and `收藏 {count}` pill.
  - `<dialog class="cmd-dialog">` (`min(92vw, 40rem)`, `8px` radius, `--backdrop` blur) supporting multi-entity instant filtering across Thinkers, Dilemmas, Controlled Tags, and Mental Models/Articles.
- **Local Board (`/board/`)**:
  - Zero-backend local collection cards (`lifeboard.saved.v2`), reading progress counter across saved thinkers' essays, share URL banner (`#v2.<ids>`) with Merge / Replace / Preview actions, A5 Print Roster friendly styles, and Private Local Reflection Note (`<textarea>` explicitly labeled never included in share URLs).

```yaml
rounded:
  tag: 2px
  arch: 3px
  DEFAULT: 3px
  dialog: 8px
  full: 9999px
```

## 5. Layout Principles

- **Container & Grid**:
  - Standard gallery/index pages: `max-w-6xl` (`1152px`) centered with `20px` (`px-5`) horizontal gutters.
  - Focused reading/detail pages (`/members/[id]/`, `/dilemmas/[id]/`, `/board/`): `max-w-4xl` (`896px`) to `max-w-5xl` (`1024px`).
  - Baseline unit: `4px` / `8px` rhythm (`py-12` to `py-16` between major sections separated by `1px solid var(--border)`).
- **Desktop vs Mobile Breakpoints**:
  - **Mobile (`< 640px` / `375px` baseline)**: Single-column stack, zero horizontal overflow, full-width search & filter controls, horizontal-scroll or cleanly wrapping filter chips, `>= 44px` tap targets, collapsible mobile nav drawer.
  - **Tablet (`640px–1023px`)**: `2-column` grids (`sm:grid-cols-2`), split metadata rows.
  - **Desktop (`>= 1024px` / `1280px–1440px`)**: `12-column` editorial hero (`7:5` split), `3-column` or `4-column` gallery grids, sticky sidebar preview panes (`lg:grid-cols-[minmax(0,1fr)_300px]` on `/members/` & `/articles/`), and sticky "When to Consult" aside on `/members/[id]/`.
- **Performance & Accessibility**:
  - `content-visibility: auto` on long card/row lists (`.cv-card`, `.cv-row`).
  - WCAG 2.2 AA contrast across both themes (`>= 4.5:1` text, `>= 3:1` controls), `prefers-reduced-motion` disables transforms/transitions, `forced-colors: active` preserves crisp borders.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 20px
  gutter-xl: 24px
  section-sm: 32px
  section-md: 48px
  section-lg: 64px

motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## 6. Design System Notes for Stitch Generation

- **Atmosphere keywords**: Curated museum gallery (light `#fafafa` / `#ffffff` / `#a62626` cinnabar seal), nocturnal thought salon (dark `#0d0d0f` / `#141417` / `#d4a574` brass), crisp `3px` architectural corners, `1px` hairlines, zero drop shadows, tabular monospace metadata, editorial serif/sans Chinese + English typography.
- **Core Pages to Redesign & Generate**:
  1. **Home (`/`)**: Cognitive calibration Hero ("面对决策困境，重塑坐标系与思维模型") + Problem quick-router + Latest High-Half-Life Articles reverse-chronological strip + Serendipity Thinker Card + Dilemma Exhibition Halls + Featured Thinkers & Remote AI Skill bar.
  2. **Articles Timeline (`/articles/`)**: Reverse-chronological (`published_at` Latest → Oldest, undated section at bottom) full-site essay & mental-model explorer with Dilemma select, Controlled Tag chips, Mental Model keyword search, Help type filter, and rich article cards showing `mental_models`, `decision_scenarios`, `tags`, `est_minutes`, and `ReadToggle`.
  3. **Members Directory (`/members/`)**: Thinker panorama with search, Dilemma/Tag/Portrait/Saved filters, sort selector (Featured / Latest / Article Count / Name / Shuffle), Gallery Card Grid vs Archival Index List with sticky preview sidebar.
  4. **Member Dossier (`/members/[id]/`)**: Editorial header with ink portrait/SVG seal, Save to Board button, Primary Site link, Profile + Cognitive Lens + "When to Consult" sticky panel, strictly reverse-chronological Reading List (`published_at` desc, `"代表篇"` badge, `mental_models`, `decision_scenarios`, `tags`, `ReadToggle`), and Related Thinkers.
  5. **Dilemma Halls (`/dilemmas/` & `/dilemmas/[id]/`)**: Grouped dilemma index cards + detail hall showing dilemma framing, recommended mental models, Primary vs Extended thinkers with starting essays & `decision_scenarios`.
  6. **My Board (`/board/`)**: Pure static local collection (`localStorage`), share URL import/merge banner, saved thinkers cards with reading progress & signature essay link, and private local reflection note textarea.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
