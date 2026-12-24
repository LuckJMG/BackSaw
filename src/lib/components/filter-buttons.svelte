<script lang="ts">
import ListFilterIcon from "@lucide/svelte/icons/list-filter";
import XIcon from "@lucide/svelte/icons/x";
import { refocus } from "#lib/focus.ts";

type Props = {
	// How many filters are on.
	count: number;
	open: boolean;
	// Where the app remembers if the filters are open. See `isStoredOpen`.
	storageKey: string;
	// A narrow list has space only for the symbols.
	compact?: boolean;
	onClear: () => void;
};

let {
	count,
	open = $bindable(),
	storageKey,
	compact = false,
	onClear,
}: Props = $props();

let filterButton: HTMLButtonElement;
const button = $derived(["btn", compact && "px-2 @lg:px-3"]);
const text = $derived(compact ? "sr-only @lg:not-sr-only" : undefined);
</script>

{#if count > 0}
	<button
		type="button"
		class={[button, "btn-ghost"]}
		title="Clear filters"
		onclick={() => {
			onClear();
			refocus(() => filterButton);
		}}
	>
		<XIcon />
		<span class={text}>Clear filters</span>
	</button>
{/if}
<button
	bind:this={filterButton}
	type="button"
	class={[button, "btn-outline aria-expanded:bg-selected"]}
	title="Filter"
	aria-expanded={open}
	onclick={() => {
		open = !open;
		localStorage.setItem(storageKey, open ? "open" : "closed");
	}}
>
	<ListFilterIcon />
	<span class={text}>Filter{count > 0 ? ` (${count})` : ""}</span>
</button>
