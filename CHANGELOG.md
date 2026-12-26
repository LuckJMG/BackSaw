# Changelog

This file lists the changes of each version of BackSaw that matter to the people who use it. The versions follow [Semantic Versioning](https://semver.org).

## 1.2.1 - 2026-12-26

### Changed

- On Linux, "Export" and "Import" open the file window of your desktop, such as the one of KDE, and not always the one of GTK.
- In History, a click on an earlier run of an entry opens that run in the panel, and marks it there and in the list.

## 1.2.0 - 2026-12-25

### Added

- "Recommended by" takes several names and links. An entry that two or more recommended goes up in Up next, and its row says how many.

### Changed

- An export can have several recommendations for one entry, so version 1.1.0 cannot import it. This version still opens your data and your exports from before.
- In All, two names in the filter "Recommended by" show only the entries that both recommended.
- The list of "After" starts with the entries of the same series, with the part before this one at the top.
- "New run" takes the place of "Start again". The new run waits in Up next until you start it, so that you can plan a replay for later.
- The fields and the buttons of an entry fill their lines. "Add next" is next to the status of an entry in progress, and "Add earlier run" is next to "Added".
- "Repeats" is always next to the release date, and is disabled until the date is full.

### Fixed

- A click on an icon selects it again in the dialog of a backlog.
- "Add several" keeps only the status after each entry, so that the next one does not get values of the last one that you do not see.
- Two quick presses of an arrow key in the ranking answer only one question, not also the next one that you did not read.
- The calendar of an entry in History stays open after you pick the year or the month, so that you can go on to the day.
- A list that opens above its field, such as the one of "After", stays next to it when a search makes it shorter.

## 1.1.0 - 2026-12-24

### Added

- Tags, which you write yourself for each entry. They filter Up next and All, and you can change them in several entries at once.

### Changed

- The dialog of a backlog is shorter: the icons open from a button, and the tags have their own section.
- An export has the tags, so version 1.0.0 cannot import it. Version 1.1.0 still opens your data and your exports from 1.0.0.

### Fixed

- Ctrl+Z takes back your last change also when the focus is in a field.

## 1.0.0 - 2026-12-24

This is the first version, for Linux and Windows.

### Added

- Backlogs for any kind of media, each with its own icon, duration unit, and review template.
- Up next, which orders the pending entries by score, duration, interest, and "I have it".
- "I have it", which you clear for an entry that you do not have. It ranks lower, and can wait for its release date.
- An order between entries, so that a second season waits for the first one.
- Releases that repeat each week, two weeks, or month for what you follow. Up next says "New today" on that day.
- The name or the link of who recommended an entry.
- History, which groups what you finished, completed, or dropped by year.
- Ranking, which orders what you tried from best to worst with a few questions.
- All, with search, filters, and changes to several entries at once.
- Reviews in Markdown, a rating from Blasphemy to Masterpiece, and the earlier times that you went through an entry.
- A button that searches for a title in your browser, on a site that you choose for each backlog.
- Export and import of all your backlogs in one file, with a way to undo an import until you close the app.
- Light and dark themes, and keyboard shortcuts for the common actions.
