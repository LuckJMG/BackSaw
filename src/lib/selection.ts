// A control that uses the arrows itself. A checkbox does not.
const USES_ARROWS =
	"input:not([type=checkbox]), textarea, [contenteditable=true], [role=listbox], [data-popover]";

// The entry before or after the open one, when the user presses an arrow key.
export function stepTarget(
	e: KeyboardEvent,
	ids: number[],
	openId: number | null,
): number | null {
	const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
	if (!step || openId === null || e.defaultPrevented) return null;
	if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return null;
	if (document.querySelector("dialog[open]")) return null;
	if ((e.target as Element).closest?.(USES_ARROWS)) return null;
	e.preventDefault();
	return neighbor(ids, openId, step);
}

export function neighbor(
	ids: number[],
	id: number,
	step: number,
): number | null {
	const index = ids.indexOf(id);
	return index < 0 ? null : (ids[index + step] ?? null);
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
