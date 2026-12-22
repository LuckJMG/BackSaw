<img src="src-tauri/icons/source/logo-small-auto.svg" alt="" width="96">

# BackSaw

You have forty games, a pile of books, and one free evening. BackSaw helps you decide what to start, because it puts first what promises the most for the time that it takes. It also remembers everything that you tried, even what you would prefer to forget.

It is a desktop app for games, books, movies, or anything else that piles up. It needs no account and no connection, since your data stays on your device.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/up-next-dark.png">
  <img src="docs/screenshots/up-next-light.png" alt="The Up next view, with two games in progress and a numbered list of the games to start after them">
</picture>

> [!WARNING]
> Export your backlogs before you update. BackSaw is a prototype and version 1 is not out yet, so a new version might not open the data of the previous one.

## How it works

You create a backlog for each kind of thing and choose how to measure its duration, for example in hours or pages. Each entry has a score, which is how good you expect it to be, and a duration. BackSaw divides the score by the duration and adjusts the result by your interest. This is why a great game of 4 hours goes before a great game of 100, which can wait for your next vacation.

Each backlog has three views:

- Up next shows what you are doing now and what to start after it, in order of priority.
- History shows what you finished, completed, or dropped, with your rating and the first sentence of your review.
- All shows every entry, with search, filters, and changes to several entries at once.

The ratings go from Blasphemy to Masterpiece in seven steps, since with more of them the names would start to mean the same. An entry also holds a review in Markdown, its dates, and the earlier times that you went through it, so you can see how your opinion changed with each replay.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/entry-dark.png">
  <img src="docs/screenshots/entry-light.png" alt="The History view with Hollow Knight open, which shows its rating, its dates, two earlier runs, and the review">
</picture>

## Where the idea comes from

BackSaw started from [A Misguided Guide To Finishing Your Gaming Backlog](https://www.youtube.com/watch?v=nkgAlnDIPMU), a video by Daryl Talks Games. The video is about games, and BackSaw takes the idea to any kind of backlog.

## Install

There is nothing to download yet, so for now you build the app from the source code. You need [Bun](https://bun.sh), [Rust](https://rust-lang.org/tools/install/), [just](https://just.systems), and the [system dependencies of Tauri](https://v2.tauri.app/start/prerequisites/).

1. Download the code and its dependencies.

   ```sh
   git clone https://github.com/LuckJMG/The-General-Backlog.git
   cd The-General-Backlog
   just setup
   ```

2. Build the app.

   ```sh
   just build
   ```

3. Open `src-tauri/target/release/bundle/` and install the package for your system.

## Your data

To make a copy of your backlogs or move them to a different computer, use Export in Settings, which saves all of them in one JSON file. Import reads that file and replaces all the backlogs that you have in the app.

## What is missing

These parts are still to come:

- A connection with external sites, to fill in the score, the duration, and the cover art of an entry.
- A personal ranking for each backlog, which you build by choosing the better of two entries.
- Statistics about what you tried and when.
- A stable database format, so that an update keeps your data.

## Development

The common tasks are `just` commands, and `just` alone shows the full list.

| Command | Use |
|---|---|
| `just dev` | Run the app and reload it when the code changes |
| `just check` | Lint the code, check the types, and run all the tests |
| `just lint` | Lint and format the code, with automatic fixes |
| `just types` | Check the Svelte and TypeScript types |
| `just test` | Run the TypeScript and Rust tests |
| `just clean` | Delete the development database, only on Linux |

The version that `just dev` runs keeps its data apart from the installed app, so you can break things without risk to your backlogs. To start with example entries, import `samples/backlogs.json`.

Before you change the code, read these documents:

- [AGENTS.md](AGENTS.md) has the product decisions, the rules of the code, and its traps.
- [DESIGN.md](DESIGN.md) defines the look and the behavior of the interface.

## Help

To report a problem or propose an idea, [open an issue](https://github.com/LuckJMG/The-General-Backlog/issues).

## License

BackSaw uses the [MIT license](LICENSE).
