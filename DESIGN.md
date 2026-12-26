# Design of BackSaw

This document defines how BackSaw looks and behaves, and gives the reason for each choice. Read it before you change the interface. The first half covers the visual language, such as colors and text, and the second half covers each part of the app.

The values of the colors are also in `src/app.css`, so change both files together.

## Principles

BackSaw is a familiar tool that feels personal. It is efficient, because its goal is to help the user finish the backlog, and it is personal, because it keeps the memory of what the user tried. These principles follow from that idea:

- The interface is grey and has no accent color, so color always has a meaning. It marks a status, an interest, a rating, or a danger.
- Each kind of value has its own form, so that the user recognizes it before reading it.
- A symbol or a word goes with every color. The app therefore needs no separate mode for color blindness.
- Each view shows only the values that help in it.
- A screenshot must make sense at any moment, even in the middle of an animation.

## Color

### Neutral colors

| Token | Use | Light | Dark |
|---|---|---|---|
| `app` | Sidebar, entry panel | `#f3f3f5` | `#202023` |
| `surface` | Main area, dialogs | `#ffffff` | `#18181a` |
| `hover` | Row under the pointer | `#f7f7f8` | `#1f1f22` |
| `selected` | Selected row, tab track | `#f1f1f3` | `#27272a` |
| `nav-selected` | Current backlog, open earlier run | `#e4e4e8` | `#303034` |
| `raised` | Current tab | `#ffffff` | `#3a3a3f` |
| `line` | Line between entries | `#ececef` | `#2a2a2e` |
| `border` | Fields, outline buttons | `#d4d4d8` | `#3f3f45` |
| `text` | Main text, primary button | `#1b1b1d` | `#ededef` |
| `muted` | Secondary text | `#636368` | `#a1a1a8` |
| `on-solid` | Text on a solid color | `#ffffff` | `#18181a` |
| `danger` | Delete, errors | `#bd2c26` | `#f28e85` |

On every background that they use, text has a contrast of at least 4.5:1 and symbols have at least 3:1. Keep these limits when you change a color.

### Status

A status is a symbol with its name. Only the symbol has the color, and the name uses `text`. The code calls the status "In progress" `active`.

| Status | Symbol | Light | Dark |
|---|---|---|---|
| Pending | Empty circle | `#b07a00` | `#e0b34a` |
| In progress | Circle with its right half filled | `#1d5fc4` | `#82b3f8` |
| Finished | Check in a solid circle | `#1c7440` | `#6fcf93` |
| Completed | Star | `#7539ba` | `#c3a0f3` |
| Dropped | Cross in a solid circle | `#bd2c26` | `#f28e85` |

### Interest

An interest is an arrow with its name, both in the same color. As in the statuses and the ratings, a cool color is positive and a warm color is negative.

| Interest | Arrow | Light | Dark |
|---|---|---|---|
| High | Up | `#0b6b85` | `#62c5da` |
| Low | Down | `#b93c0a` | `#f69a63` |

Lists show nothing for a neutral interest. They also hide the interest of an ended entry, because it no longer helps to decide.

### Rating

In a list, a rating is a filled chip with its word. The chips of both ends are solid, so that the best and the worst entries stand out. In a selected row, the pale chips get a line of 1 px in `border`, because their fill is almost the same as the background.

| Rating | Light fill | Light text | Dark fill | Dark text |
|---|---|---|---|---|
| 1 Blasphemy | `#b3261e` | `#ffffff` | `#f58a80` | `#18181a` |
| 2 Horrible | `#efd6d4` | `#b0342a` | `#443130` | `#f2938a` |
| 3 Bad | `#f6edeb` | `#a3473a` | `#2c2627` | `#dba39c` |
| 4 Neutral | `#f2f2f2` | `#5d5d62` | `#242426` | `#b0b0b6` |
| 5 Good | `#ecf1ed` | `#3f6f47` | `#252a28` | `#9cc9a6` |
| 6 Excellent | `#d3e2d8` | `#22703c` | `#2d3d34` | `#7fd09b` |
| 7 Masterpiece | `#176b36` | `#ffffff` | `#6fd693` | `#18181a` |

In an open entry, the rating is a bar of seven steps followed by the word. The user selects a step to set the rating, and a crossed circle before the steps means "Not rated". The filled steps use the text color of the rating, except in 1 and 7, which use the fill color. The empty steps are `#d5d5da` in light mode and `#3d3d43` in dark mode. In the open earlier run, they are `#c7c7cd` and `#4b4b51`, so that they stand out from its background as much as the other ones.

The interface shows the number of a rating only in the tooltip of its step, and only for the open entry, because that number is also its key there.

### Theme

The app follows the theme of the system until the user selects light or dark in Settings.

## Text

The app includes its own fonts, so it looks the same on every operating system. An open entry uses Noto Serif for all its text, because it is the personal page of the user. Everything else uses Noto Sans, including the review extracts and the dialogs. Scripts that these fonts do not cover, such as Japanese, use the fonts of the system, which keeps the app light.

| Use | Size | Weight |
|---|---|---|
| Entry title in an open entry, title of a screen with no backlogs or with data that did not load | 24 px | 600 |
| First level title in a review | 20 px | 600 |
| Backlog name, dialog title, second level title in a review | 18 px | 600 |
| Review in the expanded entry | 16 px, line height 1.625 | 400 |
| Entry title in a list, buttons, field labels, selected item | 14 px | 500 |
| Other text | 14 px | 400 |
| Chips, column titles, titles of the groups of a list | 12 px | 500 |
| Review extract in a list, help text, version, dates of an earlier run, summary of a year | 12 px | 400 |

A line of a review is 36 em wide at most.

## Space, corners, and depth

- Space uses the steps 4, 8, 12, 16, 24, 32, and 48 px. Inside a control, 2, 6, and 10 px are also possible, such as between a symbol and its text.
- All the rows of a list have the same height. It is 40 px, or 52 px in History, where a row can include a review.
- Every control, chip, panel, and dialog has corners of 6 px. A part inside a control can use less.
- Background tones separate the areas, and thin lines separate the entries of a list. There are no other separators.
- Shadows are for what floats above the app, such as a dialog. The current tab also has a small one.
- The focus is an outline of 2 px in `text`, with an offset of 2 px.

## Alignment in lists

Each kind of value has a side, and the title of a column aligns like its content.

| Value | Alignment |
|---|---|
| Text | Left |
| Value with a symbol, such as a status | Left, with the symbol first |
| Number or date | Right, with digits of equal width |
| Value with no symbol, such as a rating chip | Center |

- A duration shows its unit in every row, as in `25 h`, exactly as the user wrote it. Without a unit, it shows only the number. The app suggests abbreviations for the unit.
- All the scores of a list have the same number of decimals, two at most, so that the points align. A score that would show as zero keeps all its decimals, and the open entry shows the full value.
- A date shows only the parts that it has, as in `5 Mar 2024`, `Mar 2024`, or `2024`. A date field uses the form `2024-03-05`.
- The background of a row reaches 8 px past its text on each side.

## Icons and buttons

An icon represents the action or the value of its text, and never decorates. If no icon fits the meaning, use only text. The icon goes before the text, except an arrow that opens a menu or goes to the next page, and both share the same center. To align them, use `flex` with `items-center` on the element that holds both, because an `inline-flex` element sits on the baseline and moves off the center.

A view has one primary button, which is solid in `text`. The other buttons have an outline or no border. An outline button has the background `surface`, so that it does not look like a disabled field on the panel. Options that change the whole app, such as the theme, share one track, like the tabs of the views.

The symbol of a delete button uses `danger`. The solid `danger` button appears only in the step that confirms the delete.

## Animation

An animation shows where something comes from or where it goes, so do not add one only for decoration.

- Content stays solid and moves without jumps. Do not fade it over other content, and do not crush text. Only a dialog that closes, its backdrop, the text of a column that folds, the text of the sidebar, and a part of the entry that comes back in a new place when the panel collapses can fade.
- A dialog opens solid while its backdrop fades in, and its border keeps the edge clear. When it closes, it fades out together with the backdrop, so that none of the two stays alone. Its content stays the same until it is closed.
- The user selects the speed in Settings, from slow to normal, fast, and off. If the system asks for less motion, the default is off.
- In CSS, use the default transition time or multiply by `--motion`. In a Svelte transition, use `duration()` from `src/lib/motion.ts`.

## Logo

The logo is a bow saw that also reads as a B. The toothed blade is the stem, and the frame makes the two curves, whose meeting point does not touch the blade. It leans 30° to the left, so that it reads first as a saw.

- The logo has one color, which is `text` on the background of the app. The app icon is the light logo on a dark tile in both themes.
- In the app, the logo appears only at the end of Settings, in 16 px, next to the name and the version. `logo.svelte` draws it.
- At 32 px or less, use the small version, which has fewer and larger teeth.
- Outside the app, where there is no tile, use `logo-auto.svg` or `logo-small-auto.svg`, by the size. Both follow the theme of the system.
- The sources are in `src-tauri/icons/source/`. If you change them, generate again the files in `src-tauri/icons/` and `static/favicon.png`, and copy the small version to `logo.svelte`.

## Window and panels

The app remembers the size of the window and if it was maximized, while the desktop decides its position.

The user can drag the inner edge of the sidebar and of the entry panel to change their width, and the app remembers both. A line of 2 px in `border` marks the edge under the pointer. With the keyboard, the arrow keys move the edge. A double click or Enter brings back the first width.

| Panel | First width | Minimum | Maximum |
|---|---|---|---|
| Sidebar | 208 px | 160 px | 400 px, and 40% of the window |
| Entry panel | 352 px | 352 px, for its two columns of fields | 720 px |

## Sidebar

The sidebar lists the backlogs. Its toggle is 24 px above them, because it controls the sidebar and is not part of the list.

When it closes, the sidebar becomes a narrow strip with the toggle, the symbol of each backlog, and Settings. Everything keeps its place, and a click on a symbol opens its backlog. The names and "New backlog" fade out before the edge gets to them, and come back when there is space, so that the edge does not cut the text. The sidebar moves with the same time and the same curve as an entry panel that opens or closes. The user selects that symbol from a fixed set, which leaves out the symbols of the statuses. The set opens from a button next to the name, because most users select it only once. Without one, the symbol is the first letter of the name.

To change the order of the backlogs, the user drags them or presses Alt with an arrow key.

The delete of a backlog takes two steps. The first one says how many entries go away, and the second one asks for the name of the backlog, because nothing brings them back.

## Views of a backlog

Tabs below the name of the backlog switch between its views. They have their own line at every width, because a narrow list has no space for them next to the name, and a header that changes its height would move the list.

### Up next

This view shows what to do now. Active entries come first, with their symbol and no position. Pending entries follow in order of priority, with their position before the title. The pending entries that cannot have a position go last, in the group "Not ranked yet", because the app must not invent a priority. Each row says what is missing, such as "No duration", or the release date, which takes the place of "Don't have it". The ones that the user can complete now go first, and the releases follow by date. When the date comes, the entry moves to its place with no message.

An active entry with a next release says it before its score: "New today", "New tomorrow", the day of the week in the next six days, or the date. "New today" uses `text` with weight 500 and the others use `muted`, because only that one is something to do now. The order does not change.

Each row shows the score, the duration, and the interest, because they decide the order. An entry that the user does not have yet says "Don't have it" after its title, in `muted`, because it ranks lower. The mark goes away together with the score when the list is narrow, because it would hide the title. It stays in the list, so that the user sees what is worth getting. An entry with two or more recommenders says "Recommended by 2" in the same place and form, because it ranks higher. One recommender does not change the order, so its row says nothing. All does not show these marks, because its order does not depend on them and its titles have little space. The titles of the columns of numbers go once, above the first group.

An entry can go after a different one, such as the second season of a series. It does not appear here until that one is finished or completed, and `+2 more` after the title of the first one is the number of entries that wait behind it. A dropped entry keeps the next one out, because the user stopped there. When a new status or a change of the runs brings an entry in, takes it out, or keeps it out, the message of the change says it.

With tags in the backlog, a "Filter" button appears at the end of the line of the tabs, and opens a line of tags above the list. A user without tags sees neither. The app remembers if the line is open. Each entry keeps its position, because the tags do not change the order, so the numbers can skip. The view offers only the tags of its own entries. While a tag filters the list, "Clear filters" goes next to the button, which shows how many tags filter. In a narrow list, both buttons show only their symbols.

The order is fixed. The rows do not drag, because a drag would suggest that the user can change it. A row under the pointer shows a button before the score, which is "Start" in a pending entry and a menu of statuses in an active one. The row then moves to its new group.

### History

This view shows what the user tried. Each row has the title, the first sentence of the review, the status, the end date, and the rating. The rows go in groups by year, with the last one first, and the group "No date" goes last. The title of a year uses `text` and not `muted`, because it is a date to look for. It says how many entries it has and how many of them the user dropped, so that each year is a memory and not only a list.

A run is one time that the user goes through an entry. An entry stays in History while the user runs it again. It has one row in each year when a run ended, because it was part of each of those years. The row shows the best result, the last end date, and the rating of that year. After the title, `×2` is the number of runs in that year. Only the row of the last run has the review, because the review is the opinion of now. A click on a row opens its run in the panel: the fields of an earlier run open below the ones of the current run, and the panel scrolls to them. The row of the current run scrolls back to the top. If the row has several runs, the last one opens. The open run has the background `nav-selected`, because the panel is grey and `selected` would not show on it. A change of the open run in the panel also moves the mark in the list. The arrow keys go through all the rows.

### Ranking

This view orders what the user tried, from the best to the worst. It is apart from the rating, so the two can disagree: the rating says how good an entry was, and the ranking says which one the user prefers. Every entry of History can have a place, also a dropped one and one without a rating.

- The entries without a place go first, in the group "Not placed yet", because they are what is left to do. It shows the last three that ended or that the user added, so that it does not hide the ranking, and "Show more" shows the rest. It goes away when it is empty. Nothing else reminds the user of them.
- "Place" and "Place all" open a dialog that asks "Is Hades better than Celeste?" until only one position is left. The entry to place stays first in every question, so that the user reads only one new title. There is no answer for a tie, because the app would then have to invent an order.
- The question shows only the titles, because a rating would influence the answer. "Better" is above "Worse", as in the list, and the up and down arrow keys answer. A question takes no answer in its first 400 ms, so that a second press does not answer one that the user did not read.
- Each entry saves its place after its last question. "Back" returns to the question before, also to the one of the entry before it. If the user closes the dialog, only the current entry stays as it was.
- To correct the order, the user drags a row, presses Alt with an arrow key, or uses "Place again", which appears in the row under the pointer. The rows drag here and not in Up next, because this order belongs to the user.
- An entry that goes back to pending keeps its place, but the view hides it until it ends again. A wrong click therefore loses no answers.

The open entry shows its place below the rating, because both are the opinion of the user.

### All

This view has every entry of the backlog, to explore them. It keeps its search, filters, order, and page while the user visits another tab. Its columns also keep their place during a search or a change of page. An empty backlog shows only a message.

- Search finds a title as a person remembers it, so it ignores accents, case, symbols, and the order of the words. If no title matches, it accepts one typo in each word of four letters or more.
- A click on a column title sorts by that column, a second one reverses the order, and a third one brings back the first order. A page has 20 entries.
- A pending entry shows no start date, and no rating without an earlier run, as in the panel. The columns, the order, and the filters follow this. An entry that went back to pending keeps the hidden values.
- The Filter button opens the filters above the list, and shows how many fields filter it. The app remembers if the filters are open. The first click on an option includes it, the second one excludes it, and the third one clears it. A line crosses an excluded option.
- A range has only "From" and "To", and no way to exclude, because each side already leaves out the rest.
- "I have it" filters only the pending entries, with "Yes", "No", and "Not out yet". An included option hides all the other entries.
- "Tags" goes away without tags. Two included tags ask for entries with both, unlike the other filters, because an entry has several tags. A tag that no entry has any more does not filter.
- "Recommended by" has the names of the backlog, with the most used ones first. It shows six, and "more" shows the rest. Two included names ask for entries with both, as in the tags. Without names, the filter does not appear.

A checkbox appears in the row under the pointer, to select several entries. With Shift, a click selects all the rows from the last one. The checkbox of the column titles selects every entry that the filters show, on all the pages.

While entries are selected, a bar takes the place of the search and stays at the top during the scroll. It shows their number and the actions, which are the status, the interest, the tags, and the delete, because the other fields belong to one entry. The tags open a list that stays open, so that the user can change several. A dash in a checkbox means that only some of the entries have the tag, and a click gives it to all of them. The list goes by name, so that a click does not move it. If the new status ends the entries, an unknown end date stays empty. The interest changes only in the entries that did not end, because the app hides it in the others. If all of them ended, its button is disabled. Escape clears the selection.

## Open entry

A selected entry opens in a panel at the right of the list, for a look and for quick edits. The list stays visible and keeps the entry selected, and a second click on the entry closes the panel. For deep edits, such as the review, the user can expand the panel to the full main area.

- The buttons of the panel stay in the same place when it expands or collapses. The delete button is at the bottom of the panel, away from the fields and from the buttons that only change the view, because it acts on the whole entry. If the entry is longer than the panel, it is at its end.
- The fields and their buttons are 304 px wide at most, which is the space of the first width. Only the title and the review use more, because the other values are short.
- The expanded entry has two columns if the main area has 768 px or more. The fields keep their 304 px at the left, and the review takes the rest, up to 672 px and down to the bottom of the panel, so that both are in sight. The title and the rating go above both columns. An entry without a review shows the fields of the section in the second column, with no button to close them. It is only as wide as its columns and goes in the center, so that the button next to the title stays near them. A narrower area keeps one column.
- When the panel opens or closes, the list changes its width at the same pace, and the columns that do not fit fold at the same time. When the panel expands, it slides over the list with a border and a shadow, so that its edge is clear. The title and the fields go with its left edge, and the second column comes in from the right. When it collapses, the same happens in reverse, and the layout of the small panel comes back at the end. This takes 300 ms and starts slowly, because the panel crosses most of the window, and a fast start looks like a jump. Only transforms change during the movement, so that it stays smooth.
- The list keeps 384 px next to the panel. If there is no space for both, the panel covers the end of the list and has a shadow.
- A narrow list hides what the open entry already shows. In Up next, it hides the score. In All, it hides the score, the duration, the interest, and the dates, and in History, the status.

### Fields

The panel first shows what helps at the current moment of the entry. The rest is one step away, in a section above the review that opens with a click. It is above it, because a long review would push it out of sight.

| Entry | In sight | In the section |
|---|---|---|
| Pending | Status with a "Start" button, score, duration, interest, "I have it" with the release date, review if it has one | Recommendation, tags, entry before it, "Add next", added date, "Add earlier run" |
| Active | Rating, place in the ranking if it has an earlier run, status, "Add next", score, duration, dates of the run, interest, review | Recommendation, tags, entry before it, next release, added date, "Add earlier run" |
| Ended | Rating, place in the ranking, status, "Add next", dates of the run, "New run", review | Recommendation, tags, entry before it, score, duration, added date, "Add earlier run" |

- A field or a button of half the width never has an empty place next to it. It shares its line with a field, a button, or the title of its section, or it takes the full width. A field that cannot have a value yet stays disabled in its place. Only "Delete entry" is alone, because it acts on the whole entry.
- The label of the section names the main fields that it holds, because a word such as "More" hides them. It fits in one line of the panel.
- The earlier runs that exist are always in sight.
- An expanded entry without a review always shows the section, because it has the space.
- The app remembers if the section is open, apart for ended entries and for the others.
- The section does not close while a field in it has a value that is not valid.

### I have it

"I have it" is a checkbox for a pending entry. It is on by default, so the user clears it only for the exceptions, and the rows of those entries say "Don't have it" in Up next. The label is what the user would say, so it needs no explanation next to it. Any other status turns it on again, because the user has what they started, and Undo brings the old value back.

Without the check, the optional release date appears below it, because what is not out yet is something that the user does not have. It is not in the line of the checkbox, because "I have it" and "Release" read as one sentence there. The check hides the date and does not remove it.

The name does not mention a purchase, because an entry can also come from a library, a friend, or a subscription.

### Release

A date and "Repeats" go side by side, in the two columns of the score and the duration. The user learns one pair of fields for a premiere and for the parts that come out later.

- In a pending entry the label is "Release", and the pair is below "I have it". In an active one the label is "Next release", and the pair is in the section, because most active entries do not need it.
- "Repeats" is Never, Every week, Every 2 weeks, or Every month. It starts with Never, so that the app does not invent a rhythm. It is disabled until the date is full, so that it does not appear or go away while the user writes the date.
- A pending entry also has "Repeats", because the user knows the rhythm when they write the premiere. After "Start", the entry already has it.
- The panel of an active entry says the release below the title, as in "New Sunday, every week".
- The field of an active entry shows the next date, not the first one. To correct a pause, the user changes it once and the rhythm continues from there.
- Without a next date, the field shows the last one that the user wrote, so that a rhythm can start from the last part. The line below the title appears only for a next release.
- A change of "Repeats" also saves the date in sight, so that the date does not jump back to the first one.
- There is no end date and no time. The end of the entry stops the releases, and the app sends no notification, so a time decides nothing.

### Recommended by

The field says who or what recommended the entry. Each recommender is a name, a link, or both. They remind the user why the entry is in the backlog, and several that agree raise its priority.

- The field has the chips and the keys of the tags, because both hold several names. A name with a link has a line below it. To correct a name, the user removes it and writes it again.
- Each person or thing is there once. If the user writes a name again with a link, the link goes to the chip that exists, and replaces an older one.
- The panel says "Recommended by" and all the names below the title, in every status. Several names use the lines that they need, and each long name ends with an ellipsis.
- The field stays in the closed section, although it changes the order, because the line below the title already shows its names.
- A link shows its address only in its tooltip. The name is the link, or the name of the site if the user wrote only the address. The app does not look for the title of the page, because it does not connect to the internet for this.
- Only Up next shows how many there are, because only its order depends on them.
- The field suggests the names of all the backlogs, so that one person does not get two names. The most used one goes first. Forms that differ only in capitals, accents, or symbols are one suggestion, with the most used form, and the search accepts a typo.
- The user can always write a new name. No suggestion is current until the user goes to it with an arrow key, so Enter keeps the text. The app does not correct the text, because the user must be able to fix a name.
- A suggestion replaces only the name. If the text has a link, the link stays.

### Tags

The user classifies the entries of a backlog with their own words, such as a genre, a mood, or a place. The app suggests no tags and gives them no color, because color already has a meaning here.

- Each tag is a chip with a line in `border`, so that it does not look like a rating.
- Enter adds what the user wrote, and so does leaving the field. The field suggests the tags of the backlog, and "Create" shows that a tag is new. Forms that differ only in capitals, accents, spaces, or hyphens are one tag, which keeps its first form.
- The lists do not show the tags, because they would take the space of the title.
- A tag exists while an entry has it.
- The dialog of the backlog has a closed section with its tags, to rename or remove them. It says how many entries each one has, because a change reaches all of them. A tag that takes the name of a different one joins it, and the dialog says it before the save. A removed tag stays in its place with a "Keep" button until the save, and the message after it has Undo.

### Order

"After" is the entry that the user wants to end before this one. The user decides it for each pair, so a series can have parts in order and loose parts.

- The field is a search with the rules of the search in All. Its list does not show the entries that would make a circle. The titles that start with the same words go first, with the part before this one at the top, as in House T3 for House T4. The others go by title. The app only suggests and never fills the field, because an entry that waits leaves Up next.
- A pending entry that waits says "Waits for" and a link to the other entry below its title. It keeps its "Start" button, because the order is a suggestion.
- "Add next" opens the dialog of a new entry that goes after this one, with the same score, duration, interest, and tags, and with the next number in the title. If a next entry exists, a button with its title takes this place and opens it.
- If the user deletes an entry, the one after it follows the one before it.

### Search site

A backlog can have one site where the user looks up the score and the duration. The app opens a search of the title there in the browser, and the user copies the values, because the app does not connect to the internet.

- The button is at the end of the title, in the panel and in the dialog of a new entry. Its tooltip names the site, as in "Search on howlongtobeat.com". Without a site, there is no button. Without a title, it is disabled.
- The dialog of the backlog has a list of common sites, each with its media in `muted`. They all show a score and a duration.
- A site of the list also fills the duration unit, with a short form that is the same for one and for many, such as `h`, `min`, `ep`, `ch`, and `p`. It never replaces a unit that the user wrote. The site goes before the unit for this reason.
- With "Other…", the user searches for "backsaw" on a site and pastes the address of the results. The title then takes the place of that word, so the user does not have to learn a syntax.
- A backlog has one site, because scores of different scales in one backlog would change its order.

### Saving

Each edit saves on its own, and a message with an Undo button appears for 8 seconds. It names the field, or the entry and its new status, because the row can leave the list. It also says if the entry lost its end date. While the message is there, Ctrl+Z does the same as its button, also in a field. If the user typed something after the change, Ctrl+Z in a field takes back the text. A review saves after a pause of 0.8 seconds, and at least every 5 seconds while the user types. It has no message, because Ctrl+Z in the text takes back one step and the button would take back everything that the user wrote. If the user closes the window, the app saves the last changes first.

### Dates

Started and Ended go side by side, because they belong together. While an entry is active, Ended is disabled and says "In progress".

A date field accepts text, and its button opens a calendar that goes from the years to the months and the days. Each step saves the date, so the user can stop at the year or at the month. "Today" saves the current date.

A release date with only a year or a month counts from its first day. An entry that shows too early is easy to correct, but one that stays hidden is not. Until that day, the entry keeps its "Start" button.

### Runs

A replay stays in the same entry, with one review that the user updates. "New run" adds a pending run, because the user can want a replay for later, and "Start" is one click away. "Cancel run" is in the line of the title "Earlier runs", and goes back to the last one, also to its rating. An entry that did not end mentions the runs only in its section, unless it has an earlier one.

The earlier runs go below the fields of the current one. Each row has the status, the dates, and the rating of that time, and a click opens its fields.

A pending entry has no rating, because the user did not try it yet, unless it has an earlier run.

### Reviews

A review is Markdown, and the user edits the formatted text directly. The marks, such as `**` or `#`, appear only where the cursor is, so the rest of the text looks finished.

- A title of the third level or lower has the size of the text and weight 600.
- A quote is `muted`, with a line of 2 px in `border` at its left.
- Code has the background `selected` and the font of the review.
- A list marker is `muted`, and the lines of a long item align with its text.
- A rule is a line of 1 px in `border`.
- Links, images, and tables stay as the user wrote them, and nothing in a review opens a page. A review is the text of the user.

A backlog can have a template for its reviews. The dialog shows it only when the user edits the backlog, because a new one has no reviews yet. Each review shows the template until the user changes the text. A pending entry hides the review, because the user has nothing to say about it yet. If it already has a written review, such as before a replay, the review stays in sight. The entry stores nothing before that change, so a new template also reaches the reviews that are still empty.

## New entry and drafts

A new entry uses a dialog, because it has only short values. Only the title is required, so that the user can write down an idea at once and look for the score and the duration later. After the dialog adds it, a message with its title appears for 4 seconds. The app then goes to the view that shows the entry. If the entry waits for a different one, it is not in Up next, so the view stays and the message names the entry that it waits for. In All, the message says if the search, the filters, or the page hide the entry, and in Up next, if the tags hide it. With "Add several", the dialog stays open after each entry and says the title of the last one, because it covers the message.

A new entry starts as "Finished" in History and Ranking, and as "Pending" in Up next and All, because each view is about the past or the future. "Add next" always starts as "Pending", and a draft keeps its own status.

The interest goes after the score and the duration, as in the panel and in the lists. The status decides which fields the dialog shows. The rating and the review appear if the entry is not pending, and the end date appears if it ended. If it ended, the interest goes away, and the score and the duration go to the closed section, because they decide nothing then. "I have it" appears only if it is pending.

A closed section holds the recommendation, the tags, the entry that goes before the new one, and the next release if the new one is active, and the app remembers if it is open. "Add next" opens it. "Add several" keeps only the status for the next entry, because the other values belong to one entry, and the closed section could hide them.

If the user closes the dialog of an entry or of a backlog without saving, the dialog keeps the text as a draft. The draft stays also after the app closes, because it can hold a long text, such as a review or its template. Each backlog has its own drafts. "Add next" keeps the draft of a new entry apart, and that draft comes back after the next entry. A dialog that opens with a draft shows a "Discard draft" button, which brings back the first values.

## Menus and options

A menu and a calendar float over the app, in `surface` with a `border`. The app does not use the menus of the system, because they do not show the symbols. A menu shows each option as the lists do, with its symbol.

A set of options goes in one line. If it has an order, it goes from low to high, as in Low, Neutral, High.

## Keyboard

A shortcut is only for an action that the user does often. The tooltip of a button shows its keys, and the key `?` or a button in Settings opens the full list. That list groups the shortcuts by the place where they work, and draws each key with a border, the background `app`, and corners of 4 px.

- A key without Ctrl does nothing to an entry while the user writes in a field. A single letter is never a shortcut, because it is easy to press by mistake.
- A list is one stop for Tab. The up and down arrow keys, Home, and End move between its rows, and the left and right arrow keys move between the buttons of a row. The row with the focus shows its buttons, like the one under the pointer.
- Each group of options in the filters is one stop for Tab, and the left and right arrow keys, Home, and End move inside it.
- With an open entry, the up and down arrow keys open the entry before or after it, also when the panel covers the list. In a field, they keep their normal use.
- The keys 1 to 7 rate the open entry and 0 removes the rating, but only if the entry shows its rating.
- Delete always asks first. If entries are selected in All, it deletes them and not the open one.
- Escape also goes to the selection first, and the open entry stays. The next Escape collapses or closes the open entry. In a field of the open entry, Escape acts on that entry. In a search with text, it only clears the text. An expanded entry covers the selection, so both keys act on the entry.
- If an action takes away the element with the focus, the focus goes to the nearest place that makes sense, such as the row beside a deleted one. After a message goes away, the focus returns to where it was.
- While the user composes text with an input method, such as a Japanese one, Escape cancels only the composition.

## Errors

An error is one sentence that says what happened and, if the user can solve it, how. If the reason comes from a different place, a label of a few words goes before it, as in "Not saved: The disk is full, free some space and try again." The reader is not a technical person, so it uses common words, with no codes.

The app never shows the text of the system or of a dependency, because it helps only a developer. That text goes to the terminal or to the console. If the app does not know the cause, the message says that something went wrong, and to try again or to restart the app.

In a dialog or a form, the error goes next to the action, in `danger`. Anywhere else, it is a message at the bottom that stays until the user closes it. Some errors need more than a message:

| What fails | What the app does |
|---|---|
| A change does not save | Keeps the change on the screen, with a "Try again" button. In a different backlog, the app tries again and shows the same message. If the user closes the window, it stays open the first time to show the error, which says that a second close discards the change. |
| A field has a value that is not valid | Shows the reason in the field. If the panel closes, a message says which field did not save. |
| A link does not open | Shows the error below the recommendation, or below the title for a search. |
| The backlogs do not load | Shows the error in the whole window, with the path of the data file and a "Try again" button. |
| The entries of a backlog do not load | Shows the error in the place of the list, with a "Try again" button. |
| An import has an error | Names the entry with the problem, and says that nothing changed. |

While the file window of an import or an export is open, nothing in the app works, and Settings says to choose a file or cancel there. Without this, the user could change entries behind that window.

After an export that works, Settings stays open and says the name of the file. After an import or its undo, it stays open and says how many backlogs came in.

An import replaces everything, so the app keeps a copy of what it replaces. After an import, Settings says what came in, with "Undo" next to it. This line stays until the user uses it or closes the app, because the user must leave Settings to look at the new backlogs. "Undo" asks first, because it also takes away the changes since the import, and the app offers no way back from it.
