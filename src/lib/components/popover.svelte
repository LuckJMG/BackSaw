<script lang="ts">
import type { Snippet } from "svelte";
import { isComposing } from "#lib/shortcuts.ts";

type Props = {
	open: boolean;
	trigger: Snippet;
	children: Snippet;
	// The content takes the width of the trigger.
	fill?: boolean;
	class?: string;
};

let {
	open = $bindable(false),
	trigger,
	children,
	fill = false,
	class: className,
}: Props = $props();

const MARGIN = 8;
const GAP = 4;
let root: HTMLElement;

// A panel or a dialog around this can still move when the user opens it.
function isMoving(node: HTMLElement): boolean {
	return document.getAnimations().some(({ effect }) => {
		const target = (effect as KeyframeEffect | null)?.target;
		return target && target !== node && target.contains(node);
	});
}

// A fixed position keeps the content whole when a parent scrolls or clips.
function place(node: HTMLElement) {
	let frame = 0;
	function update() {
		// The start position can differ from 0, because a parent can be its origin.
		node.style.top = node.style.left = "0";
		node.style.bottom = "auto";
		const anchor = root.getBoundingClientRect();
		if (fill) node.style.width = `${anchor.width}px`;
		const box = node.getBoundingClientRect();
		// The opening animation scales the box from its center.
		const { offsetWidth: width, offsetHeight: height } = node;
		const startTop = box.top + (box.height - height) / 2;
		const startLeft = box.left + (box.width - width) / 2;
		const above = anchor.top - GAP - height;
		const below = anchor.bottom + GAP;
		const fits = below + height <= innerHeight - MARGIN;
		const left = Math.max(
			MARGIN,
			Math.min(anchor.left, innerWidth - MARGIN - width),
		);
		if (fits || above < MARGIN) node.style.top = `${below - startTop}px`;
		else {
			// The bottom stays next to the trigger when the content gets shorter.
			node.style.top = "auto";
			node.style.bottom = "0";
			const end = node.getBoundingClientRect();
			const startBottom = end.bottom + (height - end.height) / 2;
			node.style.bottom = `${startBottom - anchor.top + GAP}px`;
		}
		node.style.left = `${left - startLeft}px`;
		if (isMoving(node)) frame = requestAnimationFrame(update);
	}
	update();
	return () => cancelAnimationFrame(frame);
}
</script>

<svelte:window
	onpointerdown={(e) => {
		if (!root.contains(e.target as Node)) open = false;
	}}
	onresize={() => (open = false)}
	onscrollcapture={(e) => {
		// The list next to the panel can scroll on its own when a saved date moves its row.
		if ((e.target as Node).contains(root)) open = false;
	}}
/>

<div
	bind:this={root}
	class="relative"
	role="presentation"
	onkeydown={(e) => {
		if (!open || e.key !== "Escape" || isComposing(e)) return;
		// Escape closes only this, not the panel or the dialog around it.
		e.preventDefault();
		e.stopPropagation();
		open = false;
		root.querySelector("button")?.focus();
	}}
	onfocusout={(e) => {
		if (e.relatedTarget && !root.contains(e.relatedTarget as Node)) open = false;
	}}
>
	{@render trigger()}
	{#if open}
		<!-- A press on something without focus, such as a label, must not send the focus to the dialog around this. -->
		<div
			{@attach place}
			data-popover
			tabindex="-1"
			class={[
				"fixed top-0 left-0 z-20 animate-pop-in rounded-md border border-border bg-surface font-normal shadow-lg outline-none",
				className,
			]}
		>
			{@render children()}
		</div>
	{/if}
</div>
