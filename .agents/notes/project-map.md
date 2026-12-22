# Project Map

## Purpose
Desktop app to track a media backlog. It ranks pending entries by a priority score that maximizes value per unit of time. Idea source: https://www.youtube.com/watch?v=nkgAlnDIPMU (games only). The user wants it generic for any media.

## Requirements
Stated by the user on 2026-12-18. None of these settle technical choices.
- Pleasant, efficient, cross-platform, local-first, intuitive UI.
- CRUD of entries with states: pending, in progress, completed, dropped, 100% (fully exhausted, distinct from completed).
- Personal rating on one fixed 1-7 scale with labels (1 Blasfemia, 2 Horrible, 3 Malo, 4 Neutral, 5 Bueno, 6 Excelente, 7 Obra Maestra). Changed 2026-12-22 from a user-chosen scale: the product is opinionated.
- Markdown review per entry, ideally with live (WYSIWYG-like) editing.
- Timestamps: added, started, finished/dropped/100%. Used for statistics and sorting.
- Several backlogs (one per media or category: games, movies, books, series).
- Personal ranking separate from rating: binary-insertion of a new entry by better/worse comparisons, re-runnable, animated (entry beside the list, list moves toward its slot).
- Optional integration with external sources for score, duration, and cover art.
- Import and export in a standard format, always available.
- Priority 0-100 (100 = highest, integer) or an ordinal 1, 2, 3. Inputs beyond score and duration: interest (low/neutral/high), maybe time in backlog.
- Answered 2026-12-22: each backlog has three views, because a single table was not right for this much data.

## Components
Implemented (verified 2026-12-22):
- Frontend: SvelteKit 3 SPA (Svelte 5, TS strict), own components, Tailwind v4. `src/routes/+page.svelte`, `src/lib/`.
- Priority: `src/lib/priority.ts` orders entries by score / duration * interest multiplier. Pending and active entries are ordered separately.
- Backend: Tauri 2, Rust, rusqlite (bundled SQLite). `src-tauri/src/db.rs` holds all SQL and the commands.
- Import/export: JSON `{ backlogs: [{ name, unit, icon, template, entries }] }`. tauri-plugin-dialog picks the file. tauri-plugin-fs reads an import, and `db.rs` writes an export.

## Main Flow
```
UI (+page.svelte) --invoke()--> db.ts wrappers --Tauri IPC--> db.rs commands --SQL--> SQLite file (~/.local/share/com.luckjmg.backsaw/backsaw.db, or com.luckjmg.backsaw.dev in a debug build)
UI --byPriority()--> Up next. History and All read the same entries.
Import: dialog --> fs plugin reads the JSON file --> import_backlogs
Export: dialog --> export_backlogs writes the JSON file
```

## Data and Trust Boundaries
- The backlogs are in a local SQLite file. `localStorage` holds the settings of the view, and `window.json` holds the window size. No network, no auth.
- Tables `backlogs` and `entries`. Deleting a backlog cascades to its entries. No migrations: `CREATE TABLE IF NOT EXISTS`, schema change needs DB reset.
- Fixed rating scale 1-7 validated in Rust.
- External services: none yet.

## Build and Deployment
- `just dev`, `just clean`, `just lint` in `.justfile`. `bun run check`. `bun run test`. `cargo test` in `src-tauri/`. `bun tauri build` makes the packages.

## Decisions
- Stack: keep Tauri 2 + Rust + SvelteKit (user, 2026-12-18).
- Structure grows feature by feature (user, 2026-12-18).
- No migrations until a final version. Schema change = DB reset (user, 2026-12-18).
- Own UI components, no shadcn-svelte or bits-ui (user, 2026-12-22).
- Fixed 1-7 rating scale (user, 2026-12-22).
- Duration has no assumed unit. The user sets it, default none (user, 2026-12-22).
- Generic entries, priority and ranking per backlog, a replay is the same entry, with its earlier runs in `earlier` (user, 2026-12-22).

## Unknowns
- External metadata sources and how they fit local-first.
- Version and compatibility of the export format after version 1.
