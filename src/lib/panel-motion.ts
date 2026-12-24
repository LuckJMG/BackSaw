import { duration } from "#lib/motion.ts";

// Moves the expanded entry panel from its small place to its full width, or back. The panel has its
// wide layout all the time and only transforms change, because WebKitGTK is too slow to lay it out for each frame.
export function movePanel(
	panel: HTMLElement,
	smallWidth: number,
	expanding: boolean,
): Animation[] {
	const buttons = part(panel, "buttons");
	const content = part(panel, "content");
	const titleButton = part(panel, "title-button");
	if (!buttons || !content) return [];
	// Each one is how far the part is from its place in the small panel.
	const edge = panel.offsetWidth - panel.clientLeft - smallWidth;
	const left = content.offsetLeft - buttons.offsetLeft;
	const right = buttons.offsetWidth - left - content.offsetWidth;
	const move = (element: HTMLElement | null, x: number) => {
		const places = [`translateX(${x}px)`, "translateX(0)"];
		return element?.animate(
			{ transform: expanding ? places : places.reverse() },
			{
				duration: duration(300),
				easing: "cubic-bezier(0.4, 0, 0.2, 1)",
				fill: "both",
			},
		);
	};
	return [
		move(panel, edge),
		// These two stay in place on the screen.
		move(buttons, -edge),
		move(titleButton, right + left - edge),
		move(content, -left),
	].filter((a) => a !== undefined);
}

function part(panel: HTMLElement, name: string) {
	return panel.querySelector<HTMLElement>(`[data-part="${name}"]`);
}
