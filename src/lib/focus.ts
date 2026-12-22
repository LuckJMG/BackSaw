import { tick } from "svelte";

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
		refocus(() =>
			before?.isConnected
				? before
				: document.querySelector("[data-entry][tabindex='0']"),
		);
	});
}
