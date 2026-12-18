# Cobuild Progress

## Stack
- Decision (user, 2026-12-18): keep Tauri 2 + Rust + SvelteKit/Svelte 5. Reason: it is the stack that best meets the stated goals.

## Restructure scope
- Decision (user, 2026-12-18): restructure everything (docs, metadata, backend, frontend, quality). Reason: the project predates the user's current workflow with skills.
- Superseded (user, 2026-12-18): the structure grows feature by feature and adds only what each feature needs. The restructure now aligns the project with the user's current workflow.
- Decision (user, 2026-12-18): no migrations until a final version exists. Reason: nobody uses the app yet, not even the user. Schema changes keep the DB reset (`just clean`).
- Decision (user): restructure first, README after. Reason: the README describes the project structure.
- Decision (user, 2026-12-18): the restructure follows the user's workflow: add tests (Rust and TS), rewrite AGENTS.md per `update-agentsmd`, README per `project-docs` and `document-writing`, code organization per `coding-practices` (locality). Order stated by agent: code organization first, because tests, AGENTS.md, and README depend on it.
- Code-level restructure delegated by the user to the agent (2026-12-18). Agent plan: testable SQL functions + Rust tests in `db.rs`, columns moved into `data-table.svelte`, Bun tests for `priority.ts`, metadata fixes, `just test`. Then AGENTS.md, then README.
