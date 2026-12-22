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
- Open question from the user: a single table may not be the right view for this much data.

## Components
Implemented (verified 2026-12-18):
- Frontend: SvelteKit 2 SPA (Svelte 5, TS strict), shadcn-svelte, Tailwind v4, TanStack table-core. `src/routes/+page.svelte`, `src/lib/`.
- Priority: `src/lib/priority.ts` computes score / duration * interest multiplier, min-max normalized to 0-100 over non-finished rows.
- Backend: Tauri 2, Rust, rusqlite (bundled SQLite). `src-tauri/src/db.rs` holds all SQL and 7 commands.
- Import/export: JSON `{ entries: [...] }` through tauri-plugin-dialog and tauri-plugin-fs.

## Main Flow
```
UI (+page.svelte) --invoke()--> db.ts wrappers --Tauri IPC--> db.rs commands --SQL--> SQLite file (~/.local/share/com.luck.backlog/backlog.db)
UI --prioritize()--> rows with priority 0-100 --> DataTable
Settings --dialog/fs plugins--> JSON file <--> import_entries / export_entries
```

## Data and Trust Boundaries
- Local SQLite file only. No network, no auth.
- Single table `entries`. No migrations: `CREATE TABLE IF NOT EXISTS`, schema change needs DB reset.
- Fixed rating scale 1-7 validated in Rust.
- External services: none yet.

## Build and Deployment
- `just dev`, `just clean`, `just lint` in `.justfile`. `bun run check`. `cargo check` in `src-tauri/`.
- Note: AGENTS.md says `just dev` exports WEBKIT/LIBGL variables, but `.justfile` sets only `__NV_DISABLE_EXPLICIT_SYNC=1`.

## Decisions
- Stack: keep Tauri 2 + Rust + SvelteKit (user, 2026-12-18).
- Restructure to match the user's workflow, then README. Structure grows feature by feature (user, 2026-12-18).
- No migrations until a final version. Schema change = DB reset (user, 2026-12-18).
- Own UI components, no shadcn-svelte or bits-ui (user, 2026-12-22).
- Fixed 1-7 rating scale (user, 2026-12-22).

## Unknowns
- Data model for multiple backlogs, custom rating scales, timestamps, ranking.
- Main view (table or other).
- External metadata sources and how they fit local-first.
- Standard export format.
