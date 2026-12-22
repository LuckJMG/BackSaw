<script lang="ts">
import type { ClassValue } from "svelte/elements";
import { fitWidth, PANELS, type Panel, saveWidth } from "#lib/panels.ts";

type Props = {
	panel: Panel;
	label: string;
	// The edge of the window where the panel is.
	side: "left" | "right";
	width: number;
	// The panel must follow the pointer with no transition.
	dragging: boolean;
	class?: ClassValue;
};

let {
	panel,
	label,
	side,
	width = $bindable(),
	dragging = $bindable(),
	class: className,
}: Props = $props();

const STEP = 16;
// From the pointer to the edge of the panel, so that a click does not move it.
let grabOffset = 0;

function resize(next: number) {
	width = fitWidth(panel, next);
	saveWidth(panel, width);
}

const reset = () => resize(PANELS[panel].initial);
</script>

<!-- A separator that takes the focus is a control. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
	role="separator"
	tabindex="0"
	aria-label={label}
	aria-orientation="vertical"
	aria-valuenow={width}
	aria-valuemin={PANELS[panel].min}
	aria-valuemax={PANELS[panel].max}
	class={[
		"group absolute inset-y-0 z-10 flex w-2 cursor-col-resize touch-none justify-center",
		className,
	]}
	onpointerdown={(e) => {
		if (e.button !== 0) return;
		const box = e.currentTarget.getBoundingClientRect();
		grabOffset = e.clientX - (box.left + box.width / 2);
		e.currentTarget.setPointerCapture(e.pointerId);
		dragging = true;
	}}
	onmousedown={(e) => {
		// Without this, the drag selects the text of the panels.
		e.preventDefault();
	}}
	onpointermove={(e) => {
		if (!dragging) return;
		const edge = e.clientX - grabOffset;
		resize(side === "left" ? edge : innerWidth - edge);
	}}
	onlostpointercapture={() => (dragging = false)}
	ondblclick={reset}
	onkeydown={(e) => {
		const grow = side === "left" ? "ArrowRight" : "ArrowLeft";
		const shrink = side === "left" ? "ArrowLeft" : "ArrowRight";
		if (e.key === grow) resize(width + STEP);
		else if (e.key === shrink) resize(width - STEP);
		else if (e.key === "Enter") reset();
		else return;
		e.preventDefault();
	}}
>
	<span class={["w-0.5 group-hover:bg-border", dragging && "bg-border"]}></span>
</div>
