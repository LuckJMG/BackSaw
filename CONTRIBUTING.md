# Contributing to BackSaw

Thank you for your interest in BackSaw. This guide explains how to propose a change, run the app, and send your code. To learn what the app does, read the [README](README.md).

## Before you write code

BackSaw helps people remember the past, organize the present, and plan the future of the media that they consume. A feature that does not contribute to this has no place in the app, even if it is a good idea.

If you want to add or change a feature, [open an issue](https://github.com/LuckJMG/BackSaw/issues) first and explain the problem that it solves. For a bug, describe the steps to reproduce it and your operating system.

BackSaw is also an opinionated product, and these decisions are part of it:

- Ratings have seven fixed steps, because with more of them the names start to mean the same.
- Entries are the same for every kind of thing, so there are no fields only for games or only for books.
- A duration has no fixed unit, since it can be hours, minutes, or pages.
- The priority belongs to one backlog, and there is no global one.
- The data stays on the device, and the user can always export it.

## Set up the project

You need [Bun](https://bun.sh), [Rust](https://rust-lang.org/tools/install/), [just](https://just.systems), and the [system dependencies of Tauri](https://v2.tauri.app/start/prerequisites/).

1. Fork the repository and clone your fork.
2. In the folder of the project, run `just setup` to install the dependencies.
3. Run `just` to open the app.
4. To start with example entries, open Settings and import `samples/backlogs.json`.

The development app keeps its data apart from the installed one, so you can break things without risk to your backlogs.

## Commands

| Command | Use |
|---|---|
| `just` or `just dev` | Run the app and reload it when the code changes |
| `just check` | Run `lint`, `types`, and `test`, in that order |
| `just lint` | Lint and format the code, with automatic fixes |
| `just types` | Check the Svelte and TypeScript types |
| `just test` | Run the TypeScript and Rust tests |
| `just build` | Build the packages for your system |
| `just clean` | Delete the development database and all its entries, only on Linux |
| `just samples` | Replace the development database with the examples, only on Linux |

To see this list in the terminal, run `just --list`.

## How the code is organized

BackSaw has two parts. The interface is a Svelte app in `src/`, and the Rust code in `src-tauri/` opens the window and stores the data in SQLite.

The interface asks for data only through the functions of `src/lib/db.ts`, which call the commands of `src-tauri/src/db.rs`. All the SQL is in that Rust file. Both files define the fields of an entry and no test compares them, so change them together.

To change the schema of the database, add a migration at the end of `MIGRATIONS` in `db.rs`, and never change one that is already in a release, since the data of the users depends on it. If you change the export format, update `samples/backlogs.json` too, and make sure that the app still reads the older files.

## Guidelines

- Read [DESIGN.md](DESIGN.md) before you change the interface. It defines the colors, the sizes, and the behavior of each part.
- Build the interface with the components of the project, since they give the app its own personality. Do not add a component library.
- Add a dependency only if the app cannot work well without it.
- Use web features that work in Chromium and in WebKit, because Tauri uses the web engine of each system.
- Add a test for new logic. TypeScript tests go next to the file that they test, and Rust tests go in the same file as the code.

## Send your change

1. Create a branch and make your change.
2. Run `just check` and fix what fails. The lint can change files, so include those changes too.
3. Write each commit message in the form of [Conventional Commits](https://www.conventionalcommits.org), such as `fix: keep the header of a long unit inside its column`. Use the body to explain the reason for the change.
4. Open a pull request that says what changes and why. If the interface changes, add a screenshot.

GitHub runs the same checks on Linux and Windows for each pull request.

## Publish a version

Only the owner of the repository does this.

1. Write the new version in `package.json` and in `src-tauri/Cargo.toml`.
2. Run `just check`, which also updates `src-tauri/Cargo.lock`.
3. Add the version and its changes to `CHANGELOG.md`, which are also the notes of the release, and commit everything.
4. Create a tag with the version and push it, such as `git tag v1.0.0` and `git push origin main v1.0.0`.
5. Wait until GitHub builds the packages and creates a draft in the releases page.
6. Install the packages of the draft, make sure that they open, and publish the draft.
