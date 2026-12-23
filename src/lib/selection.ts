import { isDialogOpen } from "./shortcuts.ts";

// A control that uses the arrows itself. A checkbox does not.
const USES_ARROWS =
	"input:not([type=checkbox]), textarea, [contenteditable=true], [role=listbox], [data-popover]";

// The entry before or after the open one, when the user presses an arrow key.
// The rows have an id, or a key if one entry has several of them.
export function stepTarget<T>(
	e: KeyboardEvent,
	ids: T[],
	openId: T | null,
): T | null {
	const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
	if (!step || openId === null || e.defaultPrevented) return null;
	if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return null;
	if (isDialogOpen()) return null;
	if ((e.target as Element).closest?.(USES_ARROWS)) return null;
	e.preventDefault();
	return neighbor(ids, openId, step);
}

export function neighbor<T>(ids: T[], id: T, step: number): T | null {
	const index = ids.indexOf(id);
	return index < 0 ? null : (ids[index + step] ?? null);
}

// The only row that Tab reaches: the open one, the last one with the focus, or the first.
export function tabStop<T>(
	ids: T[],
	openId: T | null,
	focusedId: T | null,
): T | null {
	const stop = [openId, focusedId].find(
		(id) => id !== null && ids.includes(id),
	);
	return stop ?? ids[0] ?? null;
}

// The row that takes the place of the ones that go away: the next one, or the previous one.
export function besideGone(ids: number[], gone: number[]): number | null {
	const first = ids.findIndex((id) => gone.includes(id));
	if (first < 0) return null;
	const stays = (id: number) => !gone.includes(id);
	return ids.slice(first).find(stays) ?? ids[first - 1] ?? null;
}

// An entry can have several rows in History, and the one that Tab reaches is the last used one.
export const titleOf = (id: number | null) =>
	document.querySelector<HTMLElement>(`[data-entry="${id}"][tabindex="0"]`) ??
	document.querySelector<HTMLElement>(`[data-entry="${id}"]`);

// The title that Tab reaches in the list.
export const tabStopTitle = () =>
	document.querySelector<HTMLElement>("[data-entry][tabindex='0']");

// The entries of the rows that the list shows.
export const shownIds = () =>
	[...document.querySelectorAll<HTMLElement>("[data-entry]")].map((title) =>
		Number(title.dataset.entry),
	);

const rowOf = (target: EventTarget | null) =>
	(target as Element).closest("li, tr");

// The entry of the row that holds the focus.
export function focusedEntry(e: FocusEvent): number {
	const title = rowOf(e.target)?.querySelector<HTMLElement>("[data-entry]");
	return Number(title?.dataset.entry);
}

// Up, down, Home, and End move the focus between the rows, and left and right inside one.
export function moveFocus<T>(
	e: KeyboardEvent & { currentTarget: HTMLElement },
	ids: T[],
	openId: T | null,
) {
	if (e.defaultPrevented) return;
	if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
	const row = rowOf(e.target);
	if (!row || (e.target as Element).closest("[data-popover]")) return;
	const controls = [
		...row.querySelectorAll<HTMLElement>("button, input"),
	].filter((control) => !control.closest("[data-popover]"));
	const titles = [
		...e.currentTarget.querySelectorAll<HTMLElement>("[data-entry]"),
	];
	const controlIndex = controls.indexOf(e.target as HTMLElement);
	const titleIndex = titles.findIndex((title) => row.contains(title));
	const inside = { ArrowLeft: controlIndex - 1, ArrowRight: controlIndex + 1 }[
		e.key
	];
	const between = {
		ArrowUp: titleIndex - 1,
		ArrowDown: titleIndex + 1,
		Home: 0,
		End: titles.length - 1,
	}[e.key];
	if (inside !== undefined) controls[inside]?.focus();
	// With the open entry in the list, `stepTarget` handles these keys.
	else if (between !== undefined && !(openId !== null && ids.includes(openId)))
		titles[between]?.focus();
	else return;
	e.preventDefault();
}

// Keeps the open entry in sight. The focus follows only if it was in the list.
export function followOpen(isOpen: () => boolean) {
	return (node: HTMLElement) => {
		if (!isOpen()) return;
		node.scrollIntoView({ block: "nearest" });
		if (document.activeElement?.matches("[data-entry]"))
			node.focus({ preventScroll: true });
	};
}

// Shift and a click give the entries from the last one to this one the same state.
export function pick(
	picked: ReadonlySet<number>,
	ids: number[],
	id: number,
	from: number | null,
): Set<number> {
	const end = ids.indexOf(id);
	const start = from === null ? -1 : ids.indexOf(from);
	const range =
		start < 0
			? [id]
			: ids.slice(Math.min(start, end), Math.max(start, end) + 1);
	const next = new Set(picked);
	for (const each of range) {
		if (picked.has(id)) next.delete(each);
		else next.add(each);
	}
	return next;
}
