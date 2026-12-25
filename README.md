<p align="center">
  <img src="src-tauri/icons/source/logo-auto.svg" alt="" width="96">
</p>

# BackSaw

You have forty games, a pile of books, and one free evening. BackSaw helps you decide what to start, because it puts first what promises the most for the time that it takes. It also remembers everything that you finished or dropped, even what you would prefer to forget.

BackSaw is a desktop app for games, books, movies, series, or anything else that piles up. It needs no account and no connection, since your data stays on your device.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/up-next-dark.png">
  <img src="docs/screenshots/up-next-light.png" alt="The Up next view, with two games in progress and a numbered list of the games to start after them">
</picture>

## How it decides

You create a backlog for each kind of thing and choose how to measure its duration, for example in hours or pages. An entry needs only a title, so you can write it down before you forget it. Later you add a duration and a score, which you take from a site that you trust, and BackSaw calculates the priority:

$$\text{priority} = \frac{\text{score}}{\text{duration}} \times \text{interest} \times \text{availability} \times \text{recommendations}$$

This is why a great game of 4 hours goes before a great game of 100, which can wait for your next vacation. The interest is your say in the matter, and it is 1.25 if it is high, 1 if it is neutral, and 0.8 if it is low. The availability is 1 if you have the entry and 0.8 if you do not have it yet, so what is already on your shelf usually goes first. A high interest makes up for not having it. The recommendations count when they agree: 1.1 if two people or things recommended the entry, 1.2 if three or more did, and 1 if not.

## Features

### Plan what comes next

- **Up next** shows what you are doing now and what to start after it, in order of priority.
- **Order between entries** keeps the second season out of Up next until you finish the first one.
- **Release dates** hold back what is not out yet. If you follow something that comes out each week or month, its row says "New today" on that day.
- **Tags** classify the entries in your own words, such as a genre or a mood, so Up next can show only what fits the moment.
- **Recommended by** keeps the names or the links of everyone who recommended an entry, so you know who to thank or blame. An entry with two or more goes up in the list.
- **Title search** opens your browser on the site that you chose for the backlog, such as HowLongToBeat, Letterboxd, or Goodreads, so you can look up the score and the duration.

### Remember what you tried

- **History** groups by year what you finished, completed, or dropped, with your rating and the first sentence of your review.
- **Ratings** go from Blasphemy to Masterpiece in seven steps, because a scale of 100 only makes you doubt between a 73 and a 74.
- **Reviews** use Markdown and show the format while you write. Each backlog can have a template, so you do not start from an empty page.
- **Replays** stay in the same entry with their own dates and ratings, so you can see how your opinion changed.
- **Ranking** orders what you tried from best to worst. You place each entry by answering a few questions, such as "Is Hades better than Celeste?", and the result can contradict your ratings.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/entry-dark.png">
  <img src="docs/screenshots/entry-light.png" alt="The History view with Hollow Knight open, which shows its rating, its dates, two earlier runs, and the review">
</picture>

### Keep it in order

- **All** shows every entry of a backlog, with filters and changes to several entries at once. The search accepts accents that you skipped and small typos.
- **Undo** takes back your last change, and the app keeps the draft of a new entry if you close the window halfway.
- **Keyboard shortcuts** cover the common actions. Press `?` to see them all.
- **Light and dark themes** follow your system or stay as you prefer.
- **Export and import** save all your backlogs in one file, which you can keep as a copy or open on a different computer.

## Where the idea comes from

BackSaw started from [Por qué NUNCA TERMINAS tus JUEGOS](https://www.youtube.com/watch?v=yCWmnEHR1CI), a video in Spanish by [Betto](https://www.youtube.com/@SrtoBetto). The video is about games, and BackSaw takes the idea to any kind of backlog.

## Install

BackSaw works on Linux and Windows. Download the file for your system from the [releases page](https://github.com/LuckJMG/BackSaw/releases).

| System | File |
|---|---|
| Windows | `.exe` |
| Fedora | `.rpm` |
| Debian, Ubuntu | `.deb` |
| Other Linux systems | `.AppImage` |

- On Windows, a message says that the publisher is unknown, because the installer has no paid signature. To continue, select "More info" and then "Run anyway".
- On Fedora, install the package from a terminal in the folder of the download with `sudo dnf install ./BackSaw-*.rpm`.
- If you use the AppImage, allow it to run as a program in the properties of the file, and then open it.

There is no version for macOS yet. To build the app from the source code, read the [contributing guide](CONTRIBUTING.md).

## Your data

Your data stays in one file on your device, and a new version of BackSaw updates it when you open the app. Since BackSaw does not connect to the internet, it cannot tell you that a new version exists, so visit the [releases page](https://github.com/LuckJMG/BackSaw/releases) from time to time. Your current version is at the end of Settings.

Export and Import are also in Settings. An import replaces all the backlogs that you have in the app, so export them first if you want to keep them. If you import the wrong file, "Undo" brings your backlogs back until you close the app.

## Contributing

To run the app from the source code, learn how the project is organized, and send a change, read the [contributing guide](CONTRIBUTING.md). The look and the behavior of the interface are in the [design document](DESIGN.md).

## Help

To report a problem or propose an idea, [open an issue](https://github.com/LuckJMG/BackSaw/issues).

## License

BackSaw uses the [MIT license](LICENSE).
