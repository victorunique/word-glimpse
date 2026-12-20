# WordGlimpse

WordGlimpse is a pure-frontend British English word search game built for casual players, English learners, and families. It runs entirely in the browser with no account, no advertisements, no analytics, and full offline playability.

## Background

WordGlimpse follows the **SP-01 Sunburst Pop** single-theme design system: a vibrant, playful daylight palette tailored for teens and adults (no dark/light mode split), modern geometric typography (`Outfit` + `DM Sans`), category-matched flat vector illustrations, multi-hue highlighter paths, responsive boards down to 320px viewports, 50 curated British English themes (7,324 unique lexemes), Daily Challenges with a 30-day historical calendar, Custom Word Lists, optional English study cards, spoiler-free sharing, and full local Backup & Restore.

## Key Features

- **50 Built-In British English Themes (`1.0.0-c4`)**: Over 7,300 family-friendly words across 12 categories (including Ireland, United Kingdom, Artificial Intelligence, Computer Science, British Garden, British Baking, and 44 more), verified across all 5 difficulties (`Beginner 6x6` to `Expert 15x15`).
- **Multiple Game Modes**: Classic, Zen (no timer or score, unlimited hints), Time Trial (Stopwatch & 60s/120s/180s Countdown), and Daily Challenge.
- **Deterministic Daily Challenge & 30-Day Calendar**: One shared theme per local calendar day across all 5 difficulties, independent daily saves, immutable First attempt vs qualified Personal Best, and DST-safe streak tracking.
- **Custom Word Lists**: Create or import lists via manual entry, multi-line paste, comma-separated text, TXT, RFC 4180 CSV (with UTF-8 BOM & formula-injection safe export), or versioned JSON (`kind: "word-list"`).
- **English Learning Word Card & My Vocabulary**: Inspect found words (auto-pausing active games) or review words after completion with British IPA, part of speech, definition, example sentence, local `en-GB` speech synthesis fallback, bookmarking, and strict opt-in single-word online lookup.
- **Share & Atomic Backup**: Versioned `/play#p=...` links (with file fallback over 2,000 chars), spoiler-free Canvas PNG result cards, and SHA-256 checksummed atomic IndexedDB Backup & Restore.
- **Offline PWA**: Versioned Service Worker verifying all core shell, self-hosted WOFF2 fonts, Worker, and built-in content assets before reporting `Offline ready`.

## Architecture Overview

- `src/domain/`: Pure TypeScript rules (normaliser, difficulty specs, SHA-256 + Mulberry32 PRNG, bounded backtracking generator & independent scanner, path matcher, attempt state machine, scoring, hints, statistics, daily calendar/schedule/records, custom-list parsers/preview/exporters, vocabulary, share codecs, backup codec). Zero React, DOM, storage, or network imports.
- `src/adapters/`: Browser API wrappers (clock, IndexedDB repositories, LocalStorage pre-paint mirror, Web Audio, fullscreen, local British speech synthesis, on-demand dictionary client, Canvas result card, PWA controller).
- `src/workers/`: Dedicated Web Worker (`generator.worker.ts`) for non-blocking puzzle generation with request cancellation.
- `src/app/`: Application shell, `ThemeProvider`, shared puzzle launcher, and Zustand stores (`preferences-store`, `game-store`, `learning-store`).
- `src/features/`: Feature views (Home, Daily Calendar, Themes Setup, Board & Hint/Reveal UI, Results & Share, Custom Word Lists, Word Card & Vocabulary, Statistics, Settings & Backup/Restore, Onboarding & Help/FAQ).
- `src/styles/` & `src/assets/`: Semantic CSS custom properties (`tokens.css`) for the unified Sunburst Pop theme, Tailwind CSS v4 base styles, self-hosted SIL OFL 1.1 WOFF2 fonts (`Outfit` & `DM Sans`), category-matched script-free SVG illustrations, and `c4-themes.json`.
- `scripts/`: Content/schedule validator (`validate-content.ts`), SVG safety validator (`validate-assets.ts`), and 10,000-puzzle independent solver stress test (`stress-test-10k.ts`).

## Design Principles

- **Privacy by design**: All progress, custom word lists, and bookmarks stay on your device. No telemetry, no analytics, and zero background uploads.
- **Deterministic & verifiable**: Pure domain logic with strict TypeScript, ESLint zero-warning gates (`complexity < 10`, `max-lines-per-function < 30`), >= 95% core domain line coverage, >= 85% StrykerJS mutation score, 10,000-puzzle solver stress verification, and cross-engine Playwright E2E tests.
- **Accessible & responsive**: WCAG 2.2 AA contrast targets, visible focus rings, ARIA Grid keyboard navigation, text size scaling, Colour Assist line styles, reduced motion, and internal board scrolling down to 320px viewports.

## Development Setup

Requires Node.js >= 22 and `pnpm` (`10.32.1`).

```bash
pnpm install
pnpm run dev
```

## Build, Validation, and Testing

```bash
pnpm run lint              # ESLint (--max-warnings=0, complexity < 10, function length < 30)
pnpm run typecheck         # TypeScript strict type checking
pnpm run validate:content  # Validate 50 themes (7,324 lexemes), 250 puzzles & 396 daily schedule days
pnpm run validate:assets   # Verify SVGs have viewBox and zero scripts or external URLs
pnpm run test:stress       # 10,000-puzzle solver stress test (50 themes x 5 difficulties x 40 seeds)
pnpm run test:unit         # Vitest unit & integration suite with coverage gates
pnpm run test:mutation     # StrykerJS mutation testing (>= 85% threshold)
pnpm run build             # Vite production build to dist/ (emits precache-manifest.json)
pnpm run test:e2e          # Playwright E2E across Chromium, Firefox, and WebKit
pnpm run check:all         # Run lint, typecheck, content/asset checks, unit tests, and build
```

## Deployment

Production builds are static assets in `dist/` (excluding `docs/`, `README.md`, and `reports/`). Configure Cloudflare Pages with:

- **Production branch**: `main`
- **Build command**: `pnpm install --frozen-lockfile && pnpm run typecheck && pnpm run validate:content && pnpm run build`
- **Build output directory**: `dist`

## Usage Examples

- **Local production preview**: Run `pnpm run build && pnpm run preview` and open `http://127.0.0.1:4173`.
- **10,000-puzzle stress verification CLI**: Run `pnpm run test:stress` to verify 10,000 deterministic puzzles plus mixed-theme and unsolvable edge cases (report written to `reports/stress-10k.json`).
- **Content & schedule validation CLI**: Run `pnpm run validate:content` to verify all 50 built-in themes, 250 puzzles, and the 396-day rolling daily schedule.
