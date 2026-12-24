<script module lang="ts">
export const isStoredOpen = (storageKey: string) =>
	localStorage.getItem(storageKey) === "open";
</script>

<script lang="ts">
import ChevronRightIcon from "@lucide/svelte/icons/chevron-right";
import { type Snippet, tick } from "svelte";
import { slide } from "svelte/transition";
import { duration } from "#lib/motion.ts";

type Props = {
	// It says what the section holds.
	label: string;
	// Where the app remembers if the section is open.
	storageKey: string;
	// Opens it without a change to what the app remembers.
	open?: boolean;
	// Shows the content without the button, where there is space for it.
	alwaysOpen?: boolean;
	children: Snippet;
};

let { label, storageKey, open = $bindable(), alwaysOpen = false, children }: Props = $props();

const id = $props.id();
// svelte-ignore state_referenced_locally (the key of a section does not change)
open ??= isStoredOpen(storageKey);
let content = $state<HTMLElement>();

// The end of `alwaysOpen` must not lose a value that is not saved.
$effect.pre(() => {
	if (!alwaysOpen && content?.querySelector("input:invalid")) open = true;
});

// With `alwaysOpen`, the section changes its place, so it must not also slide.
let changesPlace = $state(false);
$effect.pre(() => {
	alwaysOpen;
	changesPlace = true;
	tick().then(() => (changesPlace = false));
});

function toggle() {
	// A closed section would lose a value that is not saved, so it stays open and shows the reason.
	const invalid = content?.querySelector<HTMLInputElement>("input:invalid");
	if (invalid) {
		invalid.reportValidity();
		return;
	}
	open = !open;
	localStorage.setItem(storageKey, open ? "open" : "closed");
}
</script>

<section>
	{#if !alwaysOpen}
		<button
			type="button"
			class="btn btn-ghost -ml-3"
			aria-expanded={open}
			aria-controls={open ? id : undefined}
			onclick={toggle}
		>
			<ChevronRightIcon class={["transition-transform", open && "rotate-90"]} />
			{label}
		</button>
	{/if}
	{#if open || alwaysOpen}
		<div
			{id}
			bind:this={content}
			class={["grid grid-cols-2 gap-4", !alwaysOpen && "pt-2"]}
			transition:slide={{ duration: changesPlace ? 0 : duration(150) }}
		>
			{@render children()}
		</div>
	{/if}
</section>
