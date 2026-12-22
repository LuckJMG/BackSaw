# Design system

This file defines the look of the app in light and dark mode. `src/app.css` holds the values. If you change a value, change both files.

## Principles

- The app is a familiar tool that feels personal. It is efficient because it helps the user finish the backlog. It is personal because it keeps the memory of what the user tried.
- The interface is grey, with no accent color. Color always has a meaning: a status, an interest, a rating, or a danger.
- Each kind of value has its own form, so that the user knows what it is before they read it.
- Color is never the only sign. A symbol or a word goes with it. There is no separate mode for color blindness.
- Show only the values that help in the current view.
- A screenshot at any moment must make sense, also in the middle of an animation.

## Neutral colors

| Token | Use | Light | Dark |
|---|---|---|---|
| `app` | Sidebar, entry panel | `#f3f3f5` | `#202023` |
| `surface` | Main area, dialogs | `#ffffff` | `#18181a` |
| `hover` | Row under the pointer | `#f7f7f8` | `#1f1f22` |
| `selected` | Selected row, tab track | `#f1f1f3` | `#27272a` |
| `nav-selected` | Current backlog | `#e4e4e8` | `#303034` |
| `raised` | Current tab | `#ffffff` | `#3a3a3f` |
| `line` | Line between entries | `#ececef` | `#2a2a2e` |
| `border` | Fields, outline buttons | `#d4d4d8` | `#3f3f45` |
| `text` | Main text, primary button | `#1b1b1d` | `#ededef` |
| `muted` | Secondary text | `#636368` | `#a1a1a8` |
| `on-solid` | Text on a solid color | `#ffffff` | `#18181a` |
| `danger` | Delete, errors | `#bd2c26` | `#f28e85` |

Text has a contrast of at least 4.5:1, and symbols have at least 3:1, on each background that they use. Keep this when you change a color.

## Status

A symbol with its name. The symbol has the color, and the name uses `text`.

| Status | Symbol | Light | Dark |
|---|---|---|---|
| Pending | Empty circle | `#b07a00` | `#e0b34a` |
| Active | Circle with its right half filled | `#1d5fc4` | `#82b3f8` |
| Finished | Check in a solid circle | `#1c7440` | `#6fcf93` |
| Completed | Star | `#7539ba` | `#c3a0f3` |
| Dropped | Cross in a solid circle | `#bd2c26` | `#f28e85` |

## Interest

An arrow with its name, both in the color. A cool color is positive and a warm color is negative, as in the statuses and the rating. Neutral interest shows nothing. Entries that ended do not show interest.

| Interest | Arrow | Light | Dark |
|---|---|---|---|
| High | Up | `#0b6b85` | `#62c5da` |
| Low | Down | `#b93c0a` | `#f69a63` |

## Rating

In a list, the rating is a filled chip with its word. The two ends are solid, so that they stand out. The interface does not show the number, except as the key in the tooltip of a step.

| Rating | Light fill | Light text | Dark fill | Dark text |
|---|---|---|---|---|
| 1 Blasphemy | `#b3261e` | `#ffffff` | `#f58a80` | `#18181a` |
| 2 Horrible | `#efd6d4` | `#b0342a` | `#443130` | `#f2938a` |
| 3 Bad | `#f6edeb` | `#a3473a` | `#2c2627` | `#dba39c` |
| 4 Neutral | `#f2f2f2` | `#5d5d62` | `#242426` | `#b0b0b6` |
| 5 Good | `#ecf1ed` | `#3f6f47` | `#252a28` | `#9cc9a6` |
| 6 Excellent | `#d3e2d8` | `#22703c` | `#2d3d34` | `#7fd09b` |
| 7 Masterpiece | `#176b36` | `#ffffff` | `#6fd693` | `#18181a` |

In an open entry, the rating is a bar of seven steps with the word. The filled steps use the text color of the rating, or the fill color for 1 and 7. The empty steps use `#d5d5da` in light mode and `#3d3d43` in dark mode. The user selects a step to set the rating. A crossed circle before the steps means "Not rated", and it is selected when the entry has no rating.

## Text

The app includes its own fonts, so that it looks the same on each operating system. An open entry uses Noto Serif for all its text, because it is the personal page of the user. Everything else uses Noto Sans, also the review extract in a list and the dialogs. Scripts that these fonts do not include, such as Japanese, use the fonts of the system, so that the app stays light.

| Use | Size | Weight |
|---|---|---|
| Entry title in an open entry, message that takes the place of a view | 24 px | 600 |
| First level title in a review | 20 px | 600 |
| Backlog name, dialog title, second level title in a review | 18 px | 600 |
| Review in the expanded entry | 16 px, line height 1.6 | 400 |
| Entry title in a list, buttons, field labels, selected item | 14 px | 500 |
| Other text | 14 px | 400 |
| Chips, column titles, section titles | 12 px | 500 |
| Review extract in a list | 12 px | 400 |

A review line has a maximum width of 36 em.

A review is Markdown, and the user edits the formatted text directly. The marks, such as `**` or `#`, appear only where the cursor is, so that the text looks finished the rest of the time. The format uses the forms of the app:

- A title of the third level or lower has the size of the text and weight 600.
- A quote has a line of 2 px in `border` at its left, and its text is `muted`.
- Code has the background `selected` and the font of the review.
- A link has an underline. A click edits its text, and Ctrl and a click open the page in the browser. While the user holds the key, the pointer over a link is a hand. On macOS, the key is Cmd. With the keyboard, Ctrl+Enter opens the link at the cursor.
- A list marker is `muted`, and the lines of a long item align with its text.
- A rule is a line of 1 px in `border`.
- Images and tables stay as the user wrote them.

A backlog can have a template for its reviews. Each review shows the template until the user changes the text, also in a pending entry, because a text that appears later is a surprise. The entry stores nothing before that, so a new template also reaches the reviews that are still empty.

## Space, corners, and depth

- Space: 4, 8, 12, 16, 24, 32, and 48 px. A row is 40 px high, or 52 px in History, where it can have a review. All rows of a list have the same height.
- Corners: 6 px on each control, chip, panel, and dialog. A part inside a control can use less.
- Background tones separate the areas. Thin lines separate the entries of a list. Use no other separators.
- Shadows are only for things that float above the app, such as dialogs, and a small one for the current tab.
- Focus: a 2 px outline in `text`, with a 2 px offset.

## Alignment in lists

- Text goes to the left. A value with a symbol, such as a status or an interest, also goes to the left, with the symbol first.
- Numbers go to the right, with digits of equal width. A duration shows its unit in each row: `25 h`. Use the unit as the user wrote it, and suggest abbreviations. If the backlog has no unit, show only the number.
- The scores of a list have the same number of decimals, two at most, so that the points align. A score that would show as zero keeps all its decimals. The open entry shows the full value.
- The background of a row reaches 8 px past its text on each side.
- Dates go to the right too, so that the years align. A date shows only the parts that it has: `5 Mar 2024`, `Mar 2024`, or `2024`. A date field uses `2024-03-05`.
- A value with no symbol, such as a rating chip, is centered.
- A column title aligns like its content.

## Views of a backlog

Tabs next to the name of the backlog switch the view. When the list is narrow, "Add entry" shows only its symbol, so that the header stays in one line. The ranking and the statistics can become tabs later.

- Up next: what to do now. Active entries come first, with their symbol and no position. Pending entries follow in priority order, with their position (1, 2, 3) before the title. The order is fixed. A row under the pointer shows a button before the duration: "Start" in a pending entry, and a menu with the statuses in an active one. The row then moves to its new group. The rows do not drag, because the user would expect to change the order.
- History: what the user tried. Each row has the title, the first sentence of the review, the status, the end date, and the rating. The last entry that ended goes first, and entries without an end date go last. An entry that the user runs again stays here.
- An ended entry shows the best result of its runs, because a dropped replay does not take away a completed one. `×2` after the title is the number of runs that ended.
- All: every entry of the backlog, to explore. It has search, sorting by any column, and a filter for each field. The Filter button opens the filters above the list and shows how many fields filter it.
- The search finds a title as a person remembers it. It ignores accents, case, symbols, and the order of the words. If no title matches, it accepts one typo in each word of four letters or more.
- In All, a checkbox appears in the row under the pointer. With Shift, a click selects all the rows from the last one. The checkbox of the column titles selects every entry that the filters show, on all pages.
- While entries are selected, a bar with their number and the actions takes the place of the search, and stays at the top while the list scrolls. The actions are the status, the interest, and the delete, because the other fields belong to one entry. Escape clears the selection.
- A status that changes for several entries leaves an unknown end date empty.
- All keeps its search, filters, order, and page while the user visits a different tab.
- The columns of All keep their place while the user searches or changes the page. An empty backlog shows only a message, with no search and no columns.

## An open entry

- A selected entry opens in a panel at the right of the list. The panel is for a look and for quick edits. The list stays visible and keeps the entry selected.
- A second click on the open entry closes the panel.
- With an open entry, the up and down arrow keys open the entry before or after it in the list, also when the panel covers the list. In a field, the arrows keep their normal use.
- When the panel opens or closes, the list changes its width at the same pace, so that it moves with the edge of the panel. The columns that do not fit fold at the same time. When the panel expands, it slides over the list. The expanded panel has a border and a shadow, so that its edge is clear while it moves.
- The delete button is at the end of the entry, away from the buttons that only change the view.
- The buttons of the panel stay in the same place when it expands or collapses.
- The list keeps 384 px next to the panel. When there is no space for both, the panel covers the end of the list and has a shadow.
- When the list is narrow, it hides the score, the duration, the interest, and the dates in All, and the status in History. The open entry shows them.
- A replay stays in the same entry, with one review that the user updates. "Start again" starts a new run, and "Cancel run" goes back to the last one. With only one run, the panel does not mention runs.
- The earlier runs go below the fields of the current run. Each row has the status, the dates, and the rating of that time. A click opens its fields.
- Each edit saves on its own. A message with an Undo button appears for 8 seconds.
- A review saves after a pause of 0.8 seconds, and at least every 5 seconds while the user types. If the user closes the window, the app saves the last changes first.
- The user can expand the panel to the full main area for deep edits, such as the review.
- A new entry uses a dialog, because it has only short values. With "Add several", the dialog stays open after each entry, and also shows the review, and the rating if the entry is not pending. After the dialog adds it, a message with its title appears for 4 seconds.
- A pending entry has no rating, because the user did not try it yet. If it has an earlier run, it can have one.

## Drafts

- If the user closes the dialog of an entry or a backlog without saving, the dialog keeps the text as a draft. Each backlog has its own drafts, and they last until the app closes.
- A dialog that opens with a draft shows a "Discard draft" button, which brings back the first values.

## Width of the panels

- The user drags the inner edge of the sidebar or of the entry panel to change its width. A line of 2 px in `border` appears on the edge under the pointer.
- A double click on the edge brings back the first width. With the keyboard, the arrow keys move the edge, and Enter brings back the first width.
- The app remembers both widths. The sidebar goes from 160 to 400 px, starts at 208 px, and takes 40% of the window at most. The entry panel goes from 352 to 720 px, and starts at 352 px, because its two columns of fields need that space.

## Errors

- An error says what happened. If the user can solve it, it then says how. Use short sentences and no codes. Show the text of the system only if the app does not know the cause.
- In a dialog or a form, the error is next to the action, in `danger`. Otherwise, it is a message at the bottom that stays until the user closes it.
- If a change does not save, the screen keeps it, and the message has a "Try again" button. If the user closes the window, it stays open the first time to show the error. The second time, it closes.
- If the user leaves a field with a value that is not valid, the field shows the reason. If the panel then closes, a message says which field did not save.
- If a link does not open, the error is below the review.
- If the backlogs do not load, the error takes the whole window, with the path of the data file and a "Try again" button.
- If the entries of a backlog do not load, the error takes the place of the list, with a "Try again" button.
- An import error names the entry with the problem, and says that nothing changed.
- After an export, Settings stays open and says the name of the file.

## Window

The app remembers the size of the window, and if it was maximized. The desktop decides the position.

## Animation

- An animation shows where a thing comes from or where it goes. Do not add one only for decoration.
- Content stays solid during an animation, and moves without jumps. Do not fade content over other content, and do not crush text. Only the backdrop of a dialog and the text of a column that folds can fade.
- A dialog closes with the reverse of its opening. It has a border, so that its edge is clear while the backdrop fades. Its content does not change until it is closed.
- The user selects the speed in Settings: slow, normal, fast, or off, from the longest time to none. If the system asks for less motion, the default is off.
- In CSS, use the default transition time or multiply by `--motion`. In a Svelte transition, use `duration()` from `src/lib/motion.ts`.

## Sidebar

- The toggle is 24 px above the backlogs, because it controls the sidebar and is not part of the list.
- The closed sidebar is a narrow strip. It shows the toggle, the symbol of each backlog, and Settings, and each one keeps its place. A click on a symbol opens its backlog.
- The user can select a symbol for each backlog from a fixed set. Without one, the symbol is the first letter of the name. The set does not include the symbols of a status.
- The user drags a backlog to change the order, or presses Alt with an arrow key.

## Icons

- An icon represents the action or the value of its text. Do not add a decorative icon. If no icon fits the meaning, use only text.
- The icon goes before the text, and its center is on the center of the text. Use `flex` with `items-center` on the element that holds both. An `inline-flex` element in a row sits on the baseline and moves off the center.

## Logo

The logo is a bow saw that also reads as a B. The toothed blade is the stem, and the frame makes the two curves. The tip between the curves does not touch the blade. The logo leans 30° to the left, so that it reads as a saw first.

- The logo has one color: `text` on the background of the app. The app icon is the light logo on a dark tile in both themes.
- Use the small version at 32 px or less. It has fewer and larger teeth.
- Outside the app, use `logo-small-auto.svg` where there is no tile. It follows the light or dark theme of the system.
- The SVG sources are in `src-tauri/icons/source/`. If you change them, generate the files in `src-tauri/icons/` and `static/favicon.png` again.

## Theme

The app follows the theme of the system by default. The user can select system, light, or dark in Settings.

## Menus and dates

- A menu and a calendar float over the app, in `surface` with a `border`. Do not use the menus of the system, because they do not show the symbols.
- A menu shows each option as the lists show it, with its symbol.
- In a filter, the first click on an option includes it, the second one excludes it, and the third one clears it. A line crosses an excluded option.
- A set of options goes in one line, from low to high if it has an order: Low, Neutral, High.
- A date field accepts text, and its button opens a calendar. The calendar starts with the years, then goes to the months and the days. Each step saves the date, so the user can stop at the year or at the month.
- Started and Ended go side by side, because they belong together. While an entry is active, Ended is disabled and says "In progress". Added goes apart from them.

## Keyboard

- A shortcut is only for an action that the user does often. The tooltip of a button shows its keys. The key `?` and a button in Settings open the full list.
- The list groups the shortcuts by the place where they work. Each key has a border and the background `app`, with corners of 4 px.
- A key without Ctrl does nothing to an entry while the user writes in a field. A single letter is never a shortcut, because it is easy to press by mistake.
- A list is one stop for Tab. The up and down arrow keys, Home, and End move between its rows, and the left and right arrow keys move between the buttons of a row. With an open entry in the list, up and down open the next one instead.
- If an action takes away the element with the focus, the focus goes to the nearest place that makes sense, such as the row of the closed entry or the row beside a deleted one. After a message goes away, the focus returns to the place that it came from.
- While the user composes text with an input method, such as a Japanese one, Escape cancels only the composition.
- The keys 1 to 7 rate the open entry, and 0 removes the rating, only if it shows its rating.
- Delete always asks first. If entries are selected in All, it deletes them and not the open one.

## Buttons

- A view has one primary button, solid in `text`. Other buttons use an outline or no border.
- Options that change the whole app, such as the theme, share one track, like the tabs of the views.
- The symbol of a delete button uses `danger`. The solid `danger` button appears only in the step that confirms a delete.
