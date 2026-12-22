<img src="src-tauri/icons/source/logo-small-auto.svg" alt="" width="96">

# BackSaw

BackSaw helps you decide what to start next from your backlog of games, books, movies, or anything else. It puts first what promises the most for the time that it takes, and it keeps the memory of everything that you tried.

It is a desktop app that works without an account or a connection, since your data stays on your device.

> [!WARNING]
> Export your backlogs before you update. BackSaw is a prototype, so a new version might not open the data of the previous one.

## How it works

You create a backlog for each kind of thing and choose how to measure its duration, for example in hours or pages. Each entry has a score, which is how good you expect it to be, and a duration. BackSaw divides the score by the duration and adjusts the result by your interest, so a short and promising entry goes before a long one with a similar score.

Each backlog has three views:

- Up next shows what you are doing now and what to start after it, in order of priority.
- History shows what you finished, completed, or dropped, with your rating and the first sentence of your review.
- All shows every entry, with search, filters, and changes to several entries at once.

An entry also holds a review in Markdown, its dates, and the earlier times that you went through it, so a replay keeps the rating that you gave the first time.

## Install

There are no published versions yet, so you build the app from the source code. You need [Bun](https://bun.sh), [Rust](https://rust-lang.org/tools/install/), and the [system dependencies of Tauri](https://v2.tauri.app/start/prerequisites/).

1. Download the code and its dependencies.

   ```sh
   git clone https://github.com/LuckJMG/The-General-Backlog.git
   cd The-General-Backlog
   bun install
   ```

2. Build the app.

   ```sh
   bun tauri build
   ```

3. Open `src-tauri/target/release/bundle/` and install the package for your system.

## Your data

To make a copy of your backlogs or move them to a different computer, use Export in Settings, which saves all of them in one JSON file. Import reads that file and replaces all the backlogs that you have in the app.

## Development

To run the app from the source code, install [just](https://just.systems) and use this command:

```sh
just dev
```

This version keeps its data apart from the installed app, so you can test without risk to your backlogs. To start with example entries, import `samples/backlogs.json`.

Before you change the code, read these documents:

- [AGENTS.md](AGENTS.md) has the product decisions, the rules of the code, and the commands for the tests.
- [DESIGN.md](DESIGN.md) defines the look and the behavior of the interface.

## Help

To report a problem or propose an idea, [open an issue](https://github.com/LuckJMG/The-General-Backlog/issues).

## License

BackSaw uses the MIT license.
