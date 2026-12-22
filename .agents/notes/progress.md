# Cobuild Progress

## Pending decision
- Decision: Baseline target for the Tauri webviews, and whether to keep the modern-web-guidance skill.
- Stage: awaiting reasoning.
- Interim: the shadcn removal uses Baseline Widely available features only (conservative default).
- Awaited reply: the user's Baseline target with a reason, and keep or remove the skill.

## Stack
- Decision (user, 2026-12-18): keep Tauri 2 + Rust + SvelteKit/Svelte 5. Reason: it is the stack that best meets the stated goals.

## Restructure scope
- Decision (user, 2026-12-18): restructure everything (docs, metadata, backend, frontend, quality). Reason: the project predates the user's current workflow with skills.
- Superseded (user, 2026-12-18): the structure grows feature by feature and adds only what each feature needs. The restructure now aligns the project with the user's current workflow.
- Decision (user, 2026-12-18): no migrations until a final version exists. Reason: nobody uses the app yet, not even the user. Schema changes keep the DB reset (`just clean`).
- Decision (user): restructure first, README after. Reason: the README describes the project structure.
- Decision (user, 2026-12-18): the restructure follows the user's workflow: add tests (Rust and TS), rewrite AGENTS.md per `update-agentsmd`, README per `project-docs` and `document-writing`, code organization per `coding-practices` (locality). Order stated by agent: code organization first, because tests, AGENTS.md, and README depend on it.
- Code-level restructure delegated by the user to the agent (2026-12-18). Agent plan: testable SQL functions + Rust tests in `db.rs`, columns moved into `data-table.svelte`, Bun tests for `priority.ts`, metadata fixes, `just test`. Then AGENTS.md, then README.
- Code restructure done (2026-12-18): commits 2004bf5, bb0d495, cf25292.
- Added modern-web-guidance skill at user request (commit ca6f6a5). Agent removed chrome-extensions, which the installer added without a request. skills.sh audit flagged the skill CRITICAL (Snyk); reported to the user.

## UI components
- Decision (user, 2026-12-22): remove shadcn-svelte and bits-ui and build own components. Reason: own visual personality, no unused generic code. Agent chose code-level replacements (native dialog, radio groups as badges, native select for the filter). Visual identity comes later.

## Rating
- Decision (user, 2026-12-22): one fixed rating scale, 1-7 (Blasfemia, Horrible, Malo, Neutral, Bueno, Excelente, Obra Maestra). Reason: a good product is opinionated. Replaces the earlier requirement of a user-chosen scale.
