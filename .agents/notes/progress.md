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
- Code restructure done (2026-12-18): commits 2004bf5, bb0d495, cf25292.
- Added modern-web-guidance skill at user request (commit ca6f6a5). Agent removed chrome-extensions, which the installer added without a request. skills.sh audit flagged the skill CRITICAL (Snyk); reported to the user.

## UI components
- Decision (user, 2026-12-22): remove shadcn-svelte and bits-ui and build own components. Reason: own visual personality, no unused generic code. Agent chose code-level replacements (native dialog, radio groups as badges, native select for the filter). Visual identity comes later.

## Rating
- Decision (user, 2026-12-22): one fixed rating scale, 1-7 (Blasfemia, Horrible, Malo, Neutral, Bueno, Excelente, Obra Maestra). Reason: a good product is opinionated. Replaces the earlier requirement of a user-chosen scale.

## Dependencies
- Decision (user, 2026-12-22): remove every dependency that is not necessary. Agent removed @tanstack/table-core (own `src/lib/sort.ts`) and @fontsource-variable/inter (never applied).
- Decision (user, 2026-12-22): remove the modern-web-guidance skill. Reason: the product is not a web page.

## Pending work
- The README was rewritten on 2026-12-22. The license is MIT (user, 2026-12-22).
- Baseline target not chosen. Default in use: Widely available.

## Data model
- Decision (user, 2026-12-22): entries are generic, with no media-specific data. Users decide how to classify them.
- Decision (user, 2026-12-22): one priority and one ranking per backlog. No global one.
- Decision (user, 2026-12-22): a replay is the same entry. The section Runs has the later decision about multiple runs.
- Decision (user, 2026-12-22): duration is an amount of time or progress with no assumed unit. The user configures the unit, and the default is none. Reason: books use pages, movies minutes, games hours. Later: a list of common units plus a custom one. The agent inferred that the unit belongs to the backlog, from the examples per medium.

## Product principle
- Decision (user, 2026-12-22): the product is opinionated. Settings can exist within the margins that the user considers compatible with the vision of the product.

## Several backlogs
- Decision (user, 2026-12-22): the app opens on the last backlog that the user selected.
- Decision (user, 2026-12-22): deleting a backlog deletes its entries. A warning says so, with a two-step confirmation.
- Decision (user, 2026-12-22): a sidebar that the user can hide switches between backlogs. Do not assume a number of backlogs or how often the user switches.
- Decision (user, 2026-12-22): ranking and statistics live inside each backlog. Reason: they derive from it.
- Decision (user, 2026-12-22): the second delete step is typing the name of the backlog.
- Implemented (2026-12-22). The user approved these agent proposals: unique name and optional free-text unit, empty first start with no demo entries, one export file with all backlogs, import replaces everything, sidebar in creation order, no move of entries between backlogs, fix of the `editing` defect.

## Design system
- Requirement (user, 2026-12-22): a clean look with a light mode and a dark mode, defined with the `ui-design` skill before more features.
- Decision (user, 2026-12-22): neutral direction (sans-serif, small corners, compact). Reason: it is familiar to new users who come from other apps.
- Decision (user, 2026-12-22): the app must feel personal and efficient. Personal, because it keeps the memory of everything in which the user invested time. Efficient, because its goal is to help the user get rid of the backlog.
- Decision (user, 2026-12-22): "ink" palette, neutral greys with no accent color. Reason: it looks cleaner.
- Decision (user, 2026-12-22): each status has its own color. Interest uses two opposite colors and a neutral one. Rating uses a gradient between two opposite colors (proposed by the user as a maybe).
- Decision (user, 2026-12-22): one form for each value. Status is a mark with text, interest is an arrow with text and neutral stays empty, rating is a filled chip. Pending and active entries show interest and priority, ended entries show the rating. The user likes how interest looks there.
- Decision (user, 2026-12-22): the rating gradient goes from red to green. Reason: cohesion of colors.
- Requirement (user, 2026-12-22): the design must work for color-blind users, maybe with symbols.
- Decision (user, 2026-12-22): ended entries do not show interest.
- Decision (user, 2026-12-22): status symbols are always visible, with no separate color-blind mode. Pending is an empty circle, active a half-filled circle, finished a check, completed a star, dropped a cross.
- Decision (user, 2026-12-22): the list shows the rating as the word only. An open entry shows the seven-step bar with the word. The number is never shown.
- Decision (user, 2026-12-22): background tones separate the areas, and thin lines separate the entries of a list, so that entries are easier to tell apart.
- Decision (user, 2026-12-22): a backlog has two views, "Up next" (active and pending entries) and "History" (ended entries). Reason: ranking and statistics are easy to add as views later.
- Decision (user, 2026-12-22): "Up next" is always in priority order. It shows the position (1, 2, 3) before the title, not the 0 to 100 value.
- Requirement (user, 2026-12-22): a list of everything, seen and pending, to explore with search and sorting by any value.
- Decision (user, 2026-12-22): the list of everything is a third view, "All", inside each backlog. It does not mix backlogs.
- Decision (user, 2026-12-22): active entries have no position number.
- Decision (user, 2026-12-22): in columns, numbers align to the right and text to the left. Options without an icon are centered.
- Decision (user, 2026-12-22): a selected entry opens in a side panel for a look and quick edits. The user can expand it for deep edits.
- Decision (user, 2026-12-22): this replaces the earlier alignment rule for icons. Options with an icon go to the left, like text. Options without an icon are centered. The duration shows its unit.
- `DESIGN.md` holds the full system. The agent proposed the exact color values, the text sizes, the spacing, the system font, the dialog for new entries, and the columns of each view.
- Decision (user, 2026-12-22): the user approved the design system with these corrections.
  - The app has its own font, chosen by the user. Reason: the letters must not change with the operating system.
  - High interest is teal and low interest is orange. Reason: the earlier colors felt reversed and did not match the meaning of the colors elsewhere.
  - Icons go in buttons and filters only if they represent what they indicate, never as decoration. They are centered with their text.
  - Units use abbreviations, such as `h`.
  - The theme follows the system by default, and Settings can change it.
  - Edits in the panel save automatically, with Undo.
- Implemented (2026-12-22). Agent choices: a Score column in All, the delete of a backlog inside its edit dialog, 8 seconds for Undo, and columns that hide by the width of the list. The sort now covers all pages.
- Decision (user, 2026-12-22): the font of the app is Noto Sans. The user likes its variants too. No variant is in use.
- Decision (user, 2026-12-22): the rating keeps red to green, and does not use the teal and orange of the interest. Reason: they are different kinds of value, and both already go from warm (negative) to cool (positive).
- Decision (user, 2026-12-22): titles in scripts that Noto Sans does not include, such as Japanese, use the fonts of the system. Reason: the app stays light.
- Decision (user, 2026-12-22): the panel of an open entry uses Noto Serif for all its text, and the rest of the app uses Noto Sans. The agent agreed: the open entry is the page of the user, and the rest is the app.

## Dates
- Decision (user, 2026-12-22): the app sets the dates by itself, and the user can correct them.
- Decision (user, 2026-12-22): a date can be empty, only a year, or a year and a month.
- Implemented (2026-12-22). Agent choices: `started` is set when an entry becomes active, and `ended` when it ends, only if they are empty. An entry that goes back to pending or active loses its end date. An entry that the user adds as already ended gets no end date, because it can have ended long ago. A change between ended statuses keeps the end date. History goes from the last end date to the first.

## First use of the app (user, 2026-12-22)
- Decision: the product is called BackSaw. Reason: logs are processed with saws. The identifier is now `com.luckjmg.backsaw`.
- Superseded (see Runs): several runs of one entry wait. The core of the product must work first.
- Requirement: a native title bar that takes little space.
- Requirement: History shows only the first sentence of the review, or a separate summary field. The agent chose the first sentence, because it needs no extra field.
- Requirement: controls show the hand pointer, menus follow the style of the app and show symbols, dates can also come from a calendar, all fields can filter the list, and a second click on an entry closes it.
- Requirement: interest options go Low, Neutral, High. A "not rated" option replaces the Clear button. Started and Ended belong together, and the hint about optional month and day is not necessary.
- Decision: the core is the management of a backlog without an external connection. The user considers what exists now as the core, so polish comes before new features.
- Requirement: the calendar goes from years to months to days, and the user can stop at any step.
- Requirement: a filter can also exclude a value, with a second click.
- Requirement: the panel buttons do not move when the panel expands.
- Requirement (user, 2026-12-24): the layout of the expanded entry uses its space, and is not the one of the small panel.
- Agent choices (2026-12-24): the fields at the left and the review at the right. A pending entry without a review shows the section in the second column.
- Decision (user, 2026-12-24): an expanded entry without a review goes in the center. The user likes the layout with a review.
- Requirement (user, 2026-12-24): the content of the entry panel moves with the panel when it expands and collapses.
- Rejected (user, 2026-12-24): the delete button in the column of the fields, and a line above it that cuts the review.
- Decision: the identifier uses the name `luckjmg`.
- Decision: a screenshot at any moment of use must make sense. It is a design rule in `DESIGN.md`.
- Requirement: Settings stays visible with the sidebar closed. Animations exist, and the user can turn them off or change the speed. All rows of History have the same height. The user can order the backlogs by hand.
- The user doubted that delete belongs at the top of the panel. The agent moved it to the end of the entry.
- Decision (user, 2026-12-22): each backlog can have a symbol from a set in the style of the app, and the closed sidebar shows it. The first letter is the default. No "Add entry" symbol there, because the button is always visible at the top of the view.
- Requirement (user, 2026-12-22): dialogs also animate when they close.

## Runs
- Decision (user, 2026-12-22): several runs live in the same entry, with one review. Reason: the user likes to update the review with each new experience. A user who wants to keep an old opinion can write sections in the review, so the app does not store old versions.
- Decision (user, 2026-12-22): each earlier run keeps the rating that the entry had, so that the change of opinion is visible.
- Decision (user, 2026-12-22): an ended entry shows the best result of its runs.
- The user noted that the runs also show when an entry was finished and when it was completed, with no extra field.
- Implemented (2026-12-22). Agent choices: a replay stays in History while it is active, the date and status filters look at the runs, and the user can add an earlier run by hand.
- Decision (user, 2026-12-26): a row of History opens its own run in the panel. The rating at the top stays the current one, because the ranking and the review also belong to the whole entry. Not chosen: a panel whose top fields change to the run, and one row for each entry.
- Later decision (user, 2026-12-25): "New run" replaces "Start again" and leaves the entry pending, so that a replay can wait. The user rejected two buttons, "Start again" and "Start later".
- Decision (user, 2026-12-25): no button or field of half the width stays alone in its line. This moved "Cancel run", "Delete run", "Add earlier run", "Add next", and the end date of a new entry, and it keeps "Repeats" in sight while it is disabled. The cost is that "Add earlier run" of an ended entry is in the closed section.

## Markdown reviews

- Requirement (user, 2026-12-22): edit the Markdown of a review with live preview.
- Implemented with CodeMirror 6 (2026-12-22). Reason for the dependency: an own editor over `contenteditable` must solve undo, selection, and input methods for three web engines.
- Agent choices: a line of dashes is always a rule, an indent does not make code, and HTML stays as text. History skips the titles and the marks of the review.
- Decision (user, 2026-12-22): Ctrl and a click open a link, with the opener plugin of Tauri. The app opens only `http` and `https` pages.
- Later decision (user, 2026-12-23): a review has no links and no images. Both stay as text, and this replaces the decision about Ctrl and a click. Tables also stay as text.

## Width of the panels

- Requirement (user, 2026-12-22): the user can resize the panels, a double click brings back the first width, and the widths stay after the app closes.
- Agent choice: the widths are in `localStorage` with the other settings of the view, not in the export.

## Quick changes without the panel

- Decision (user, 2026-12-22): a button moves an entry between "Up next" and "In progress", not a drag. Reason: the priority sets the order, and a drag looks like a manual order.
- Decision (user, 2026-12-22): in All, the user can select several entries to change the status or the interest, or to delete them. A group that ends keeps an unknown end date empty.
- Decision (user, 2026-12-22): no edits inside the table for now. The arrow keys open the next entry in the panel. If this is not enough, edit only the score and the duration in the table.
- Agent choice: an entry that goes back to pending loses a start date of today, because the start was a mistake.
- Decision (user, 2026-12-22): shortcuts for a new entry, the search, the three views, Undo, the rating, and the delete. Ctrl+Z works only while the Undo message is visible.

## Review template

- Requirement (user, 2026-12-22): a backlog can have a template that each review starts with.
- Agent choices: the template is not stored in the entry until the user changes the text.
- Decision (user, 2026-12-22): a pending entry shows the template too, because it is confusing if the text appears later.

## Before version 1

- Decision (user, 2026-12-22): no migrations, no version in the export file, and no automatic backups before version 1.
- Decision (user, 2026-12-22): the development data is apart from the installed app, the errors are clear and short and give the solution, the app remembers the window size, and the search works as a person remembers a title.
- Decisions (user, 2026-12-23): version 1 is for Linux and Windows, and macOS waits. The app keeps a copy of the data only before an update of the database and before an import. This replaces the decision about no migrations. The data of the installed app was only for tests.
- Decision (user, 2026-12-24): the undo of an import shows only after the import, not always. Agent choices: it shows until the user uses it or closes the app, and the copy stays in the data folder. This replaces the button "Undo last import".
- Agent choices: A release candidate goes before version 1. The time in the backlog as an input of the priority waits until after version 1.
- Agent choices: the search accepts typos only if nothing else matches. The app saves the window size with own code, not with the plugin of Tauri.

## Progressive use

- Requirement (user, 2026-12-23): the complex features stay, because they solve a real problem, but the user must be able to discover them little by little.
- Decision (user, 2026-12-23): the user approved these proposals of the agent.
  - The panel shows what helps at the moment of the entry, and a section with a clear label holds the rest. `DESIGN.md` has the table.
  - Only the title of an entry is required. The pending entries without a score or a duration go in their own group, with no position.
  - The status decides which fields a new entry shows, and "Add several" only keeps the dialog open.
  - A pending entry has a "Start" button in the panel. Up next shows the score.
  - The review template appears only when the user edits a backlog, and the app remembers if the filters are open.
- Rejected: an "advanced mode" in Settings and features that unlock with use, because they hide things without a visible reason. A second level inside the filters, because they are already one step away.

## Errors

- Decision (user, 2026-12-23): the user never reads technical text. An error is clear and short, for a person who is not technical, and gives a solution if there is one. This replaces the earlier rule that showed the text of the system for an unknown cause.
- Decision (user, 2026-12-23): an error fits in one sentence.

## Series and seasons

- Problem (user, 2026-12-23): a second season could have more priority than the first one. The user drops long series halfway, so separate seasons are easier to handle.
- Decision (user, 2026-12-23): each part is its own entry, and an entry can go after a different one. The user connects two entries only if it would bother them that the app suggests the second one first.
- Rejected: parts inside an entry, because they need a second set of status, dates, and rating. An average score of the chain, because the row could not explain its position. Named groups, because they add work and do not decide what to start. If the user needs more than the search, tags are better than groups.
- Decision (user, 2026-12-23): entries that are not released are the next feature, with a release date and their own group at the end of Up next.
- Later decision (user, 2026-12-24): "Add several" clears "After" after each entry. This replaces the choice of an agent to put each entry after the last one.
- Implemented (2026-12-23), both. No calendar and no notifications, because that is a different product.
- Agent choices: a release date without a day counts from the first day of its month or year, a dropped entry keeps the next one out of Up next, and "Start" works on an entry that waits.
- Decision (user, 2026-12-23): the entries without a score or a duration and the ones that are not released share one group, "Not ranked yet", and each row says why. This replaces the two groups. Reason: they felt like the same thing, and a release without values jumped from one group to the other.

## Entries that the user does not have

- Decision (user, 2026-12-23): an entry that the user does not have yet has a lower priority, by 0.8, and stays in Up next. Reason: it is better to start what the user already has, unless the other one is very good.
- Decision (user, 2026-12-23): the app lowers what is missing and does not raise what the user has. The order is the same, but the user marks only the exceptions.
- It is apart from the interest, because the user can want something that they do not have.
- Rejected: an own group in Up next (it hides what is worth getting), price, store, and platform.
- Decision (user, 2026-12-23): the form has the checkbox "I have it", on by default, with no text that explains it. It replaces the checkbox "To get". Reason: it reads as what the user would say. The rows still say "To get".
- Decision (user, 2026-12-23): the rows of Up next say "Don't have it" and not "To get", so that they match the checkbox. All shows no mark, because its order does not depend on it and the mark cut the titles.
- Decision (user, 2026-12-23): a pending entry hides the review, unless it has a written one. This replaces the decision to show the template there. An active or a dropped entry shows it.
- Agent choice: any status other than pending clears the mark.

## Recommendation

- Decision (user, 2026-12-23): an entry can say who or what recommended it, with the name "Recommended by". Rejected names: Source, Heard about it from, Why it's here.
- Decision (user, 2026-12-23): a link is hidden behind the name, such as the name of the channel of a video.
- Decision (user, 2026-12-23): the first version has only the field. Suggestions of names, a filter, and statistics by name wait until the user knows if they fill the field often.
- Decision (user, 2026-12-24): the field suggests the names that the user already wrote, so that they do not have to remember the exact form. The filter still waits.
- Later decision (user, 2026-12-24): the filter exists now. See "Filters for the new fields".
- Agent choices: the names come from all the backlogs, and the app never corrects the text by itself.
- Agent choice: one text and not two fields, because a second one would be almost always empty. The name can be read from the text later.
- Later decisions (user, 2026-12-24): an entry can have several recommenders, as chips with the behavior of the tags. The recommenders feed the priority: 1.1 with two, and 1.2 with three or more. This replaces "it does not feed the priority". The rows of Up next say "Recommended by 2". Two included names in the filter of All ask for both.
- Reasons: one recommender says only where the entry came from, so the order of before does not change. The limit of 1.2 stays below a high interest, because the voice of the user counts more, and does not make up for the 0.8 of an entry that the user does not have.
- Rejected: a click on a chip to edit it, because the tags do not have it. A weight for each person. A split of the old texts at the commas, because it would break names such as "Un top de RPG, de Kotaku".
- Risk: a user who sets a high interest because many recommended the entry counts it two times, which gives 1.5.

## Release date inside "I have it"
- Decision (user, 2026-12-24): the release date is no longer its own field. It appears next to "I have it" when the user clears it, and goes away with the check. Reason: it was very specific, and both fields answer if the user can start the entry now.
- Consequence: an entry that the user has cannot keep its release date. An import turns the entries with an old future date into entries that the user does not have, and removes the other dates.
- Decision (user, 2026-12-24): no migrations until version 1 is final. The schema changes directly.
- Decision (user, 2026-12-24): the export file also stays at version 1 until version 1 of the app is out. An import no longer changes the entries with an old future date.
- Later decision (user, 2026-12-24): the date goes below the checkbox and the check does not remove it. See "Releases that repeat".

## Releases that repeat
- Decision (user, 2026-12-24): the release date and the next part of an active entry are one feature, with a date and "Repeats". Reason: both say when something new comes out.
- Decision (user, 2026-12-24): there is no end date, because the end of the entry stops it.
- Decision (user, 2026-12-24): the date and "Repeats" go below "I have it" in two columns. The user rejected the version in one line, because it was tight and read as "I have it release".
- Rejected: a calendar for each backlog. The list already orders the releases, History has the past by year, and a date without a day has no place in a calendar.
- Rejected: a mark for the parts that the user watched, because the app would become a tracker of episodes.
- Agent choices: no time, "Never" as the first value, and the same order in the list on the day of a release.

## Statistics and tags
- Decision (user, 2026-12-24): no statistics in the app. A user who wants them exports the backlogs and analyzes the data in a tool made for that. Reason: the app is only to manage the backlog. This also removes the postponed statistics by recommender.
- Consequence: no tags for now, because the user wanted them for statistics. If the user needs to choose by the situation, such as "coop", tags as a filter of Up next can come back.

## Tags
- Decision (user, 2026-12-24): the app has tags, which each user defines. This replaces "no tags for now". Reason: they help to choose what to start, such as a book to learn from and not a story, or one genre of games.
- Decision (user, 2026-12-24): two included tags ask for both, unlike the other filters. Consequence: "RPG or strategy" needs two looks.
- Decision (user, 2026-12-24): a user who does not want tags must not see them. The field is in the closed section, and the filter of Up next opens from a button that appears with the first tag.
- Decision (user, 2026-12-24): Up next has a button that clears the filters.
- Agent choices: no table of tags and no "Add tag" in the dialog of the backlog, because a tag without entries decides nothing. No colors, groups, or suggested tags. A tag that takes the name of a different one joins it.

## Filters for the new fields
- Decision (user, 2026-12-24): All gets the filters "I have it" and "Recommended by". The names come only from the open backlog.
- Rejected: a way to exclude a range or a word. "From" and "To" already cover "less than" and "more than", and the search is to find a title that the user remembers.
- Rejected: filters for the release date, "Repeats", "After", and the place in the ranking, because they do not help to find an entry. This replaces "all fields can filter the list".
- Consequence: a recommendation that is only a link has no name, so no option finds it.

## New entry by view
- Decision (user, 2026-12-24): "Add entry" starts as "Finished" in History and Ranking. Only the first status depends on the view, and the status decides the fields. Rejected: a different form for each view, because the button would be less predictable.
- Decision (user, 2026-12-24): the score and the duration of an entry that ended go to the closed section, as in the panel. "Add several" clears them after each one.
- Later decision (user, 2026-12-24): "Add several" clears the score and the duration after every entry, also a pending one. Reason: after a change to "Finished", the closed section hid the values of the last entry and the app saved them.
- Later decision (user, 2026-12-24): "Add several" keeps only the status. This also clears the interest, "I have it", the recommendation, and the tags.
- Decision (user, 2026-12-24): "Not placed yet" starts with the last entries that ended or that the user added.

## Personal ranking
- Decisions (user, 2026-12-23): the ranking can contradict the rating, dropped entries are in it, and an entry needs no rating. Reason: it is a separate system, and a user can drop something because it is very bad.
- Decisions (user, 2026-12-23): "Not placed yet" goes above the ranking and goes away when it is empty. The question is "Is A better than B?", about the entry to place. The binary search goes to the end.
- Rejected: an "About the same" answer. The entry would go below the other one, and the user never said that the other one is better.
- Decisions (user, 2026-12-23): the tabs have their own line, the user corrects the order with a drag or Alt and an arrow key, and an entry that goes back to pending keeps its hidden place.
- Agent choices: three entries in sight in "Not placed yet", no ratings in the question, and no message after an entry ends.

## Years in History
- Decision (user, 2026-12-23): no view for statistics. History groups its entries by year instead. Reason: only the years help the user remember, and the other ideas (rating against score, what the user drops, interest, recommenders) are curiosities that decide nothing. This replaces the plan of statistics.
- Decision (user, 2026-12-23): an entry with runs in different years is in each of those years, because it was part of them.
- Fact (user, 2026-12-23): the score comes from an external source. It is not what the user expects.
- Agent choices: one row for each year and not for each run, runs without a date in "No date", and the review only in the row of the last run.

## Duration units
- Decision (user, 2026-12-23): no list of common units. Reason: the user writes the unit once for each backlog, so a list saves almost nothing. This replaces the plan of 2026-12-22.
- Later decision (user, 2026-12-23): a preset of the search site fills the unit. See "Search site".

## External sources
- Decision (user, 2026-12-23): the app does not get the score, the duration, or the cover art from external services. The user writes them. This replaces the earlier plan.
- Reason: the user wants no accounts, no keys, and no server, and no set of services gives everything with those limits.
- Findings (2026-12-23): MangaBaka (manga, manhwa, light novels) and Open Library (books) need no key. TMDB and IGDB need one, and Twitch does not allow an app to expose the secret of IGDB. Cinemeta and the search of Steam work without a key, but no terms allow the use by other apps. No source without a key gives the duration of games. AniList prohibits its use in competing trackers.

## Review of the use (2026-12-24)
- Decisions (user, 2026-12-24): the draft of an entry or of a backlog stays after the app closes. A review has no Undo message. The message of a status names the entry.
- Rejected (user, 2026-12-24): a line in Up next that explains the order.
- Agent choices: a change that did not save goes to the next backlog that the user opens, and Settings stays open after an import.

## Search site
- Decision (user, 2026-12-23): a button at the title opens a search of it in the browser, on the site of the backlog. The user copies the score and the duration by hand.
- Decisions (user, 2026-12-23): one site for each backlog, with no search engine between. A list of presets with their short units, because the setup of a site is hard.
- Rejected: two sites for one backlog, and DuckDuckGo. The user found them too complicated.
- Rejected presets: music, web novels, board games, podcasts, and courses. The user can use "Other…".
- Findings (2026-12-23): Letterboxd shows an average of 5 and the minutes. IMDb shows a movie as "2h 49m", so it is only for series. Letterboxd answers with an error to a slash or a backslash in a title, so the app sends a space.
- Agent choices: the backlog keeps the address and not the name of the preset, and no shortcut opens the search.
- Decision (user, 2026-12-24): a high interest is 1.25 and not 1.2, so that it cancels the 0.8 of an entry that the user does not have. Low stays at 0.8, the inverse of high.

## File window on Linux
- Decision (user, 2026-12-25): the file window is the one of the desktop, through the XDG portal, and not the GTK one that Tauri uses by default. Without a portal, the plugin uses Zenity.
- Finding (2026-12-25): KDE shows the name of its portal as the title if the app gives none, so each file window has a title.
