<script lang="ts">
import type { Snippet } from "svelte";

type Props = {
	open: boolean;
	trigger: Snippet;
	children: Snippet;
	class?: string;
};

let {
	open = $bindable(false),
	trigger,
	children,
	class: className,
}: Props = $props();

const MARGIN = 8;
const GAP = 4;
let root: HTMLElement;

// A fixed position keeps the content whole when a parent scrolls or clips.
// The start position can differ from 0, because a parent can be its origin.
function place(node: HTMLElement) {
	const anchor = root.getBoundingClientRect();
	const box = node.getBoundingClientRect();
	const above = anchor.top - GAP - box.height;
	const below = anchor.bottom + GAP;
	const fits = below + box.height <= innerHeight - MARGIN;
	const top = fits || above < MARGIN ? below : above;
	const left = Math.max(
		MARGIN,
		Math.min(anchor.left, innerWidth - MARGIN - box.width),
	);
	node.style.top = `${top - box.top}px`;
	node.style.left = `${left - box.left}px`;
}
</script>

<svelte:window
	onpointerdown={(e) => {
		if (!root.contains(e.target as Node)) open = false;
	}}
	onresize={() => (open = false)}
	onscrollcapture={(e) => {
		if (!root.contains(e.target as Node)) open = false;
	}}
/>

<div
	bind:this={root}
	class="relative"
	role="presentation"
	onkeydown={(e) => {
		if (!open || e.key !== "Escape") return;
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
		<div
			{@attach place}
			data-popover
			class={[
				"fixed top-0 left-0 z-20 animate-pop-in rounded-md border border-border bg-surface font-normal shadow-lg",
				className,
			]}
		>
			{@render children()}
		</div>
	{/if}
</div>
