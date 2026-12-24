<p align="center">
  <img src="src-tauri/icons/source/logo-auto.svg" alt="" width="96">
</p>

# BackSaw

You have forty games, a pile of books, and one free evening. BackSaw helps you decide what to start, because it puts first what promises the most for the time that it takes. It also remembers everything that you finished or dropped, even what you would prefer to forget.

The idea is to take care of the past, the present, and the future of what you play, read, or watch, so you can remember what you tried, organize what you are doing now, and plan what comes next.

BackSaw is a desktop app for games, books, movies, or anything else that piles up. It needs no account and no connection, since your data stays on your device.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/up-next-dark.png">
  <img src="docs/screenshots/up-next-light.png" alt="The Up next view, with two games in progress and a numbered list of the games to start after them">
</picture>

## How it works

You create a backlog for each kind of thing and choose how to measure its duration, for example in hours or pages. An entry needs only a title, so you can write it down before you forget it. Later you give it a score, which you take from a site that you trust, and a duration. If you choose that site for the backlog, a button next to the title of an open or new entry searches for it in your browser. With both, BackSaw calculates the priority:

$$\text{priority} = \frac{\text{score}}{\text{duration}} \times \text{interest}$$

The interest is 1.2 if it is high, 1 if it is neutral, and 0.8 if it is low. This is why a great game of 4 hours goes before a great game of 100, which can wait for your next vacation. If you do not have an entry yet, clear "I have it": its priority is also multiplied by 0.8, and Up next says "Don't have it".

Each backlog has four views:

- Up next shows what you are doing now and what to start after it, in order of priority. A second season waits for the first one, and what is not released yet waits for its date, which you write after you clear "I have it". A series or a manga that you follow can repeat its release each week or month, and its row says "New today" on that day.
- History shows what you finished, completed, or dropped in each year, with your rating and the first sentence of your review.
- Ranking orders what you tried from best to worst. To place an entry, you answer a few questions such as "Is Hades better than Celeste?", and the order can disagree with your ratings.
- All shows every entry, with search, filters, and changes to several entries at once.

The ratings go from Blasphemy to Masterpiece. An entry also holds a review in Markdown, who recommended it, its dates, and the earlier times that you went through it, so you can see how your opinion changed with each replay.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/entry-dark.png">
  <img src="docs/screenshots/entry-light.png" alt="The History view with Hollow Knight open, which shows its rating, its dates, two earlier runs, and the review">
</picture>

## Where the idea comes from

BackSaw started from [A Misguided Guide To Finishing Your Gaming Backlog](https://www.youtube.com/watch?v=nkgAlnDIPMU), a video by [Daryl Talks Games](https://www.youtube.com/@DarylTalksGames). The video is about game backlogs, and BackSaw takes it to any kind.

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

Your data stays in one file on your device, and a new version of BackSaw updates it when you open the app. BackSaw does not look for new versions, because it does not connect to the internet, so visit the [releases page](https://github.com/LuckJMG/BackSaw/releases) from time to time. To see your version, open Settings.

To make a copy of your backlogs or move them to a different computer, use Export in Settings, which saves all of them in one JSON file. Import reads that file and replaces all the backlogs that you have in the app. If you import the wrong file, "Undo" in Settings brings your backlogs back until you close the app.

## Contributing

To run the app from the source code, learn how the project is organized, and send a change, read the [contributing guide](CONTRIBUTING.md). The look and the behavior of the interface are in the [design document](DESIGN.md).

## Help

To report a problem or propose an idea, [open an issue](https://github.com/LuckJMG/BackSaw/issues).

## License

BackSaw uses the [MIT license](LICENSE).
