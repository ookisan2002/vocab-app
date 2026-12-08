# VocabMaster Bento Studio 2.0 — Design System Master Specification

> **Identity:** `VocabMaster Bento Studio 2.0 — Editorial Paper, 3D Tactile Deck & Precision Focus`
> **Stack:** React 19 + Vite + Ant Design v6 (`ConfigProvider` v6 tokens) + Custom CSS Tokens (`[data-theme="light"]` / `[data-theme="dark"]`)
> **Primary Language Support:** Vietnamese (`vi`) + English (`en`) + IPA Phonetics

---

## 1. Design Philosophy & Visual Direction

VocabMaster Bento Studio 2.0 is a focused TOEIC & workplace vocabulary training workbench built around **editorial legibility**, **3-zone Bento spatial clarity**, **physical 3D card tactility**, and **low-fatigue long-session contrast**.

- **Default Mode (Light — Warm Paper + Forest Teal):** Optimized for daylight reading and paper-like clarity, avoiding harsh `#FFFFFF` page washouts by grounding the canvas in warm off-white `#F7F7F4` with crisp `#FFFFFF` elevated cards.
- **Alternate Mode (Dark Slate — Neutral Graphite):** Engineered for evening study without purple/indigo AI slop or glowing shadows—grounded in neutral graphite `#0D0F12` and `#15181E` with high-legibility `#F4F4F5` ink and `#2DD4BF` teal accents.
- **Mode Distinction:**
  - **Learn Mode:** Forest Teal (`#0F766E` light / `#2DD4BF` dark) signals comprehension and steady retention.
  - **Quiz & Exam Mode:** Warm Amber (`#B45309` light / `#FBBF24` dark) signals active recall and timed assessment.

---

## 2. Strict Anti-AI-Slop Rules

1. **NO Purple Neon Dark Mode:** `#7c6af7`, `#5b52e0`, `#16142a`, `#0d0d17`, and violet gradients are strictly banned.
2. **NO Card `linear-gradient(...)`:** Cards, sidebars, chat bubbles, and buttons use flat, crisp surfaces (`var(--bg-surface)`, `var(--bg-subtle)`) with `1px` structural borders and optional `3px` solid semantic accent borders.
3. **NO Glowing Colored `box-shadow`:** Elevation uses subtle neutral shadows (`--shadow-sm`, `--shadow-card`, `--shadow-modal`). Never use colored glow shadows (`0 0 12px rgba(...)`).
4. **NO Emojis as UI / Nav / Action Icons:** Navigation, actions, statuses, and controls must use `@ant-design/icons` or crisp inline SVGs—never raw emoji characters.
5. **Consistent Radius Scale:** Strictly adhere to `6px` (`--radius-sm`), `10px` (`--radius-md`), `14px` (`--radius-lg`), and `999px` (pills / keycaps / avatars).
6. **Accessible Motion & Focus:**
   - Every interactive element must display a clear `:focus-visible` ring (`2px solid var(--brand-primary); outline-offset: 2px;`).
   - Respect `@media (prefers-reduced-motion: reduce)` by disabling non-essential animations and transitions.

---

## 3. Three-Layer Token Architecture

### Layer 1 & 2: Semantic Theme Tokens (`src/App.css`)

#### Light Mode — Warm Paper + Forest Teal (`:root`, `[data-theme="light"]`) — DEFAULT

| Token | Value | Role |
|---|---|---|
| `--bg-canvas` | `#F7F7F4` | Warm paper page canvas |
| `--bg-surface` | `#FFFFFF` | Primary cards, rail, drawers |
| `--bg-subtle` | `#EDEBE4` | Recessed tracks, secondary panels, inputs |
| `--bg-hover` | `#E5E3DB` | Hover state for subtle surfaces |
| `--bg-elevated` | `#FFFFFF` | Floating overlays, popovers, drawers |
| `--bg-deck-shadow` | `#F1EFE8` | Lower paper layer fill in physical 3D card stack |
| `--border-subtle` | `#E4E2DA` | Hairline dividers & card borders |
| `--border-strong` | `#D1CEC4` | Input borders, interactive outlines |
| `--text-primary` | `#18181B` | Primary headings, headwords, body ink |
| `--text-secondary` | `#52525B` | Secondary copy, definitions, labels |
| `--text-muted` | `#626875` | Metadata, timestamps, hints (WCAG AA) |
| `--brand-primary` | `#0F766E` | Primary CTA fill, focus rings, active controls |
| `--brand-accent` | `#0D9488` | Interactive hover / secondary teal |
| `--brand-fg` | `#0F766E` / `#2DD4BF` (dark) | High-contrast teal foreground for pills, tags & inline accents across both themes |
| `--brand-tint` | `rgba(15, 118, 110, 0.08)` | Subtle teal fill for badges & active pills |
| `--brand-border` | `rgba(15, 118, 110, 0.28)` | Teal border for subtle chips & calls |
| `--learn-accent` | `#0F766E` | Learn card accent & badges |
| `--learn-tint` | `rgba(15, 118, 110, 0.08)` | Learn example & status background |
| `--learn-border` | `rgba(15, 118, 110, 0.28)` | Learn card / example border |
| `--quiz-accent` | `#B45309` | Quiz/Exam amber accent |
| `--quiz-tint` | `rgba(180, 83, 9, 0.08)` | Quiz highlight & hover tint |
| `--quiz-border` | `rgba(180, 83, 9, 0.28)` | Quiz card accent border |
| `--success` | `#15803D` | Mastered / correct feedback |
| `--success-tint` | `rgba(21, 128, 61, 0.09)` | Correct option & badge fill |
| `--success-border` | `rgba(21, 128, 61, 0.28)` | Correct feedback border |
| `--info` | `#0369A1` | Sync status, Vietnamese label, edit accent |
| `--info-tint` | `rgba(3, 105, 161, 0.08)` | Info chip background |
| `--info-border` | `rgba(3, 105, 161, 0.28)` | Info chip border |
| `--danger` | `#DC2626` | Errors, wrong answers, destructive actions |
| `--danger-tint` | `rgba(220, 38, 38, 0.08)` | Error feedback & danger button fill |
| `--danger-border` | `rgba(220, 38, 38, 0.28)` | Error border |
| `--highlight-word-bg` | `#FEF3C7` | Inline target keyword highlight fill |
| `--highlight-word-fg` | `#92400E` | Inline target keyword highlight ink |

#### Dark Mode — Dark Slate Neutral Graphite (`[data-theme="dark"]`)

| Token | Value | Role |
|---|---|---|
| `--bg-canvas` | `#0D0F12` | Neutral graphite page canvas |
| `--bg-surface` | `#15181E` | Primary cards, rail, drawers |
| `--bg-subtle` | `#1E222A` | Recessed tracks, secondary panels, inputs |
| `--bg-hover` | `#262B35` | Hover state for subtle surfaces |
| `--bg-elevated` | `#1B1F27` | Floating overlays, popovers, drawers |
| `--bg-deck-shadow` | `#12151B` | Lower paper layer fill in physical 3D card stack |
| `--border-subtle` | `#222731` | Hairline dividers & card borders |
| `--border-strong` | `#2A2F3A` | Input borders, interactive outlines |
| `--text-primary` | `#F4F4F5` | Primary headings, headwords, body ink |
| `--text-secondary` | `#A1A1AA` | Secondary copy, definitions, labels |
| `--text-muted` | `#8B929E` | Metadata, timestamps, hints |
| `--brand-primary` | `#0F766E` | Primary CTA fill |
| `--brand-accent` | `#2DD4BF` | High-contrast teal accent text & links |
| `--brand-fg` | `#2DD4BF` | High-contrast teal foreground for pills & tags |
| `--brand-tint` | `rgba(45, 212, 191, 0.12)` | Subtle teal fill for badges & active pills |
| `--brand-border` | `rgba(45, 212, 191, 0.28)` | Teal border for subtle chips & calls |
| `--learn-accent` | `#2DD4BF` | Learn card accent & badges |
| `--learn-tint` | `rgba(45, 212, 191, 0.10)` | Learn example & status background |
| `--learn-border` | `rgba(45, 212, 191, 0.28)` | Learn card / example border |
| `--quiz-accent` | `#FBBF24` | Quiz/Exam amber accent |
| `--quiz-tint` | `rgba(251, 191, 36, 0.12)` | Quiz highlight & hover tint |
| `--quiz-border` | `rgba(251, 191, 36, 0.30)` | Quiz card accent border |
| `--success` | `#4ADE80` | Mastered / correct feedback |
| `--success-tint` | `rgba(74, 222, 128, 0.12)` | Correct option & badge fill |
| `--success-border` | `rgba(74, 222, 128, 0.28)` | Correct feedback border |
| `--info` | `#38BDF8` | Sync status, Vietnamese label, edit accent |
| `--info-tint` | `rgba(56, 189, 248, 0.12)` | Info chip background |
| `--info-border` | `rgba(56, 189, 248, 0.28)` | Info chip border |
| `--danger` | `#F87171` | Errors, wrong answers, destructive actions |
| `--danger-tint` | `rgba(248, 113, 113, 0.12)` | Error feedback & danger button fill |
| `--danger-border` | `rgba(248, 113, 113, 0.28)` | Error border |
| `--highlight-word-bg` | `rgba(251, 191, 36, 0.16)` | Inline target keyword highlight fill |
| `--highlight-word-fg` | `#FDE68A` | Inline target keyword highlight ink |

---

## 4. Typography & Scale

All loaded fonts include full Vietnamese (`vietnamese`) and Latin character sets via Google Fonts (`index.html`):

| Role | Variable | Font Stack | Weights |
|---|---|---|---|
| **Editorial Serif (Headwords & Exam Reading Prompts)** | `--font-serif` | `'Newsreader', Georgia, serif` | `400` italic, `500`, `600`, `700` |
| **UI & Body** | `--font-sans` | `'Inter', 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif` | `400`, `500`, `600`, `700` |
| **Display & Section Titles** | `--font-display` | `'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif` | `500`, `600`, `700`, `800` |
| **IPA, Keycaps, Counters, Timers** | `--font-mono` | `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace` | `400`, `500`, `600` |

- **Editorial Serif Pairing:** `.study-headword` and exam reading prompts render in `var(--font-serif)` (`Newsreader`) for classic dictionary/editorial authority, contrasting cleanly with crisp `Inter` definitions and `Plus Jakarta Sans` Bento headings.
- **Monospace Numerals:** Telemetry KPIs, SRS intervals, exam countdowns, and option keycaps (`[1]`–`[4]`) use `font-family: var(--font-mono)` and `font-variant-numeric: tabular-nums`.
- **IPA Phonetics:** `.ipa-text` renders in `var(--font-mono)` with muted secondary contrast so phonetic transcriptions remain crisp alongside serif headwords.

---

## 5. Geometry, Shadows & Elevation

| Token | Value | Usage |
|---|---|---|
| `--radius-sm` | `6px` | Inline code, keycaps, compact tags, small icon buttons |
| `--radius-md` | `10px` | Inputs, standard buttons, option tiles, example callouts |
| `--radius-lg` | `14px` | Study deck cards, Bento cards, exam surfaces, drawers |
| `--radius-pill` | `999px` | Segmented pills, status badges, avatars, indicator dots |
| `--shadow-sm` (Light) | `0 1px 2px rgba(24, 24, 27, 0.05)` | Subtle buttons, stack cards & dock |
| `--shadow-card` (Light) | `0 2px 8px rgba(24, 24, 27, 0.05), 0 1px 2px rgba(24, 24, 27, 0.04)` | Study deck faces, Bento cards & exam panels |
| `--shadow-modal` (Light) | `0 16px 40px rgba(24, 24, 27, 0.14)` | Dialogs & overlay drawers |
| `--shadow-sm` (Dark) | `0 1px 2px rgba(0, 0, 0, 0.28)` | Subtle buttons, stack cards & dock |
| `--shadow-card` (Dark) | `0 4px 16px rgba(0, 0, 0, 0.32)` | Study deck faces, Bento cards & exam panels |
| `--shadow-modal` (Dark) | `0 20px 48px rgba(0, 0, 0, 0.55)` | Dialogs & overlay drawers |

---

## 6. 3-Zone Desktop Bento Architecture & Responsive Dock

- **Desktop Studio Shell (`.studio-shell`):** Full-viewport flex workbench (`min-height: 100vh`) replacing the legacy centered 1-column shell:
  1. **Zone 1 — Left Navigation Rail (`.studio-rail`):** Sticky `232px`–`236px` vertical rail (`100vh`, `position: sticky; top: 0;`) housing brand mark, sectioned navigation pills (`.studio-nav-btn` with left active accent bar), theme toggle, and account/sync footer (`.studio-rail-footer`).
  2. **Zone 2 — Center Study Stage (`.studio-center-col` inside `.studio-bento-grid`):** `minmax(0, 1fr)` main stage with top 1-row context strip (`.stage-toolbar`) and the physical 3D flashcard deck or 2x2 Bento quiz grid (`.quiz-options-bento`).
  3. **Zone 3 — Right Telemetry & Activity Bento Column (`.studio-right-col`):** `320px` fixed-track Bento column containing crisp `.bento-card` panels, 2-column `.bento-kpi-grid` metrics, and scrollable `.bento-feed-list` activity items.
- **Responsive Breakpoints:**
  - `<= 1120px`: `.studio-bento-grid` collapses to 1 column; `.studio-right-col` reflows into a 2-column horizontal Bento grid below the stage.
  - `<= 900px` / Tablet & Mobile (`<= 768px`): `.studio-rail` hides cleanly and transitions to `.studio-mobile-header` at top + sticky `.studio-mobile-dock` bottom navigation bar (`padding-bottom: calc(10px + env(safe-area-inset-bottom))`).
  - `<= 640px`: Single-column `.studio-right-col`, `.quiz-options-bento`, `.exam-type-grid`, and `.exam-options-bento`; compact card padding (`min-height: 260px; padding: 16px` on `.flip-card-face` and stacked `.card-actions`) so cards fit comfortably above `.studio-mobile-dock`.

---

## 7. Core Architectural Systems

### Physical 3D Card Flip System (CSS Grid `rotateY(180deg)`)
- **Paper Stack Wrapper (`.deck-stack-wrap`):** Renders two subtle offset paper deck layers behind the active card via `::before` and `::after` (`translateY(6px) scale(0.985)` and `translateY(12px) scale(0.97)` with `pointer-events: none; z-index: 0;`).
- **3D Perspective & Flip Inner:**
  - `.flip-card-perspective`: `perspective: 1600px; z-index: 2;`
  - `.flip-card-inner`: `display: grid; transform-style: preserve-3d; transition: transform 0.56s cubic-bezier(0.22, 1, 0.36, 1);`
  - `.flip-card-inner.is-flipped`: `transform: rotateY(180deg);`
- **Shared Grid Faces:**
  - `.flip-card-face` (`grid-area: 1 / 1; backface-visibility: hidden; min-height: 390px; border-top: 3px solid var(--learn-accent);`) ensures front and back faces automatically share height without layout shift.
  - `.flip-card-face--front` / `.flip-card-front` & `.flip-card-face--back` / `.flip-card-back`: Explicit `pointer-events` gating prevents hidden faces from intercepting clicks or text selection.

### Split Exam Workspace (`ExamSetup` & `ExamRoom`)
- **Workspace Container (`.exam-workspace-shell`):** `max-width: 1120px` container.
- **ExamSetup (`.exam-setup-split`):** 2-column configurator & launchpad (`minmax(0, 1.45fr) minmax(280px, 0.9fr)`), featuring selectable 2-column `.exam-type-grid` / `.exam-type-card` cards across 3 usage modes (`fill_blank`, `typed_recall`, `translate`, active state with `--brand-tint` & `--brand-border`) and the `activeRecallHideTarget` toggle.
- **ExamRoom (`.exam-room-split`):** `290px` sticky left rail (`.exam-sidebar-sticky`) housing live clock pill (`.exam-timer-pill`) and 5-column `.exam-matrix-grid` question matrix alongside the right paper stage (`typed_recall` blank input, progressive hint tags, `.exam-options-bento` A/B/C/D answer tiles, and hidden-target workplace prompts).
- **Learn & Quiz Inline Cues:** `LearnCard` (back face) and `QuizCard` (post-answer feedback) surface danger-tinted `Hay nhầm` pills when `isRepeatedlyMissed(wordState)`, 1-line `.study-inset` TOEIC confusable tips, `WordRelationsRow` (`variant: 'card' | 'quiz' | 'compact'`) pairing semantic `--learn-tint` / `--brand-fg` (`Đồng nghĩa`) and `--quiz-tint` / `--quiz-accent` (`Trái nghĩa`) wrapped pills, and `WordNoteCallout` (`.study-inset` grammar/usage `Ghi chú`), without card swipe-to-advance gestures.
- **Schema-Driven Word Forms (`vocabSchema.js` + `VocabFormFields`):** Add/Edit modals share `VocabFormFields` (`FORM_FIELDS` grouped cleanly into responsive `<Flex wrap="wrap">` half-rows and full-width textareas) and keep AI bulk format templates (`BULK_PIPE_FIELDS`, currently 9 columns including `note`) synchronized from a single schema module.

### Slide-Over Right Drawer AI Tutor (`<Drawer placement="right">`) & Overlay Scroll Lock
- Uses Ant Design `<Drawer placement="right">` (`100%` width on `<= 900px` portrait tablet/mobile, `780px` slide-over on `> 900px`) with `.ai-drawer-body` and full-height `.ai-modal-layout` (`height: 100%` without fixed `max-height: 720px` clipping).
- Preserves collapsible `.ai-sidebar` session history, `.ai-context-strip`, `.ai-messages-container`, `.ai-formatted-content` Markdown blocks (with `.ai-code-header` exposing a context-sensitive **`Nhập N từ`** button when `parseBulkVocabText(code)` matches valid vocab entries), `.ai-prompts-drawer`, and `.ai-input-dock`.
- **iPadOS/Touch Overlay Isolation (`useOverlayLock` + `overlayScrollLock.js`):** Ref-counted scroll & pointer lock attaches when any `Drawer` or `Modal` opens, freezing `html`/`body` scroll position (`overlay-scroll-locked` + `position: fixed; overscroll-behavior: none`), setting `inert`, `aria-hidden="true"`, and `pointer-events: none; touch-action: none` on background layout regions, and blocking capture `touchmove`/`wheel` outside active scrollable overlay containers.

---

## 8. Ant Design `ConfigProvider` & Store Contract

### Ant Design `ConfigProvider` (`src/main.jsx`)
- **Light Algorithm:** `theme.defaultAlgorithm`, `colorPrimary: '#0F766E'`, `colorBgBase: '#F7F7F4'`, `colorBgContainer: '#FFFFFF'`, `colorBorder: '#E4E2DA'`, `colorBorderSecondary: '#ECEAE3'`, `colorText: '#18181B'`, `colorTextSecondary: '#52525B'`, `borderRadius: 10`.
- **Dark Algorithm:** `theme.darkAlgorithm`, `colorPrimary: '#0F766E'`, `colorLink: '#2DD4BF'`, `colorBgBase: '#0D0F12'`, `colorBgContainer: '#15181E'`, `colorBgElevated: '#1B1F27'`, `colorBorder: '#2A2F3A'`, `colorBorderSecondary: '#222731'`, `colorText: '#F4F4F5'`, `colorTextSecondary: '#A1A1AA'`, `borderRadius: 10`.
- **Component Overrides:**
  - `Segmented`: `trackBg` (`#EDEBE4` / `#1E222A`), `itemSelectedBg` (`#FFFFFF` / `#2A303B`), `itemSelectedColor` (`#18181B` / `#F4F4F5`).
  - `Button`: `fontWeight: 500`, `controlHeight: 38`.
  - `Card`: `borderRadiusLG: 14`.
  - `Modal` & `Drawer`: `borderRadiusLG: 14`.

### Theme Persistence & Store Contract (`src/store/useStore.js`)
- Storage key: `vocab_ui_theme` (`'light'` | `'dark'`).
- Default value: `'light'` whenever `localStorage` is absent, unreadable, or holds any value other than `'dark'`.
- SSR / Node test safety: all `localStorage` and `document` reads/writes are guarded with `typeof localStorage !== 'undefined'` and `typeof document !== 'undefined'` inside `try/catch`.
- Syncs `<html data-theme="...">` and `document.documentElement.style.colorScheme`.
