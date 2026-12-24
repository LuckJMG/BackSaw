import { tick } from "svelte";
import { tabStopTitle } from "./selection.ts";
import { hasModifier } from "./shortcuts.ts";

// The focused element is gone, disabled, or in a panel that slides out.
function isFocusLost(): boolean {
	const active = document.activeElement;
	return (
		!active ||
		active === document.body ||
		active.closest(":disabled, [inert]") !== null
	);
}

// Call it next to a change that can take away the focused element.
// The focus moves only if the change took it away.
export async function refocus(find: () => Element | null | undefined) {
	await tick();
	// The list must not jump for a user who scrolled it with the pointer.
	if (isFocusLost())
		(find() as HTMLElement | null)?.focus({ preventScroll: true });
}

// The arrows, Home, and End move the focus between the buttons of a group.
export function moveBetweenButtons(
	e: KeyboardEvent & { currentTarget: HTMLElement },
) {
	if (hasModifier(e)) return;
	const buttons = [
		...e.currentTarget.querySelectorAll<HTMLButtonElement>("button:enabled"),
	];
	const current = buttons.indexOf(e.target as HTMLButtonElement);
	const next = {
		ArrowLeft: current - 1,
		ArrowRight: current + 1,
		Home: 0,
		End: buttons.length - 1,
	}[e.key];
	if (next === undefined) return;
	e.preventDefault();
	buttons[next]?.focus();
}

// For a message that goes away with an `out` transition. If it holds the focus, the focus
// goes back to the place that it came from, or to the list if that place is gone.
export function returnFocus(message: HTMLElement) {
	let before: Element | null = null;
	message.addEventListener("focusin", (e) => {
		const from = e.relatedTarget as Element | null;
		if (!message.contains(from)) before = from;
	});
	message.addEventListener("outrostart", () => {
		if (!message.contains(document.activeElement)) return;
		refocus(() => (before?.isConnected ? before : tabStopTitle()));
	});
}
