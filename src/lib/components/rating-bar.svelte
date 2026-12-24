<script lang="ts">
import BanIcon from "@lucide/svelte/icons/ban";
import { type EntryRating, RATING_LABELS, RATING_VALUES } from "#lib/db.ts";

type Props = {
	value: EntryRating | null;
	// The keys 0 to 7 rate only the open entry, so only its bar shows them.
	showKeys?: boolean;
	onChange: (value: EntryRating | null) => void;
};

let { value, showKeys = false, onChange }: Props = $props();

const name = $props.id();
// Undefined means that the pointer is not on an option, and null is "not rated".
let hovered = $state<EntryRating | null>();
const shown = $derived(hovered === undefined ? value : hovered);
// The ends have a solid fill, and the middle ones have a pale fill.
const color = $derived(
	shown &&
		`var(--rating-${shown}-${shown === 1 || shown === 7 ? "fill" : "text"})`,
);
</script>

{#snippet option(step: EntryRating | null, label: string)}
	<input
		type="radio"
		class="peer sr-only"
		{name}
		value={step}
		checked={value === step}
		onchange={() => onChange(step)}
		aria-label={label}
	/>
{/snippet}

<fieldset class="flex h-8 items-center gap-2">
	<legend class="sr-only">Rating</legend>
	<div class="flex items-center" onpointerleave={() => (hovered = undefined)} role="presentation">
		<label class="mr-2" title="Not rated{showKeys ? " (0)" : ""}" onpointerenter={() => (hovered = null)}>
			{@render option(null, "Not rated")}
			<span
				class="flex size-6 items-center justify-center rounded-md border border-transparent text-muted outline-offset-2 outline-text peer-checked:border-border peer-checked:bg-selected peer-checked:text-text peer-focus-visible:outline-2 hover:text-text"
			>
				<BanIcon class="size-4" />
			</span>
		</label>
		{#each RATING_VALUES as step (step)}
			<label class="py-3 pr-1" title="{RATING_LABELS[step]}{showKeys ? ` (${step})` : ""}" onpointerenter={() => (hovered = step)}>
				{@render option(step, RATING_LABELS[step])}
				<span
					class="block h-2 w-5 rounded-xs outline-offset-2 outline-text peer-focus-visible:outline-2"
					style:background={shown && step <= shown ? color : "var(--step-empty)"}
				></span>
			</label>
		{/each}
	</div>
	<span class={shown ? "font-medium" : "text-muted"}>
		{shown ? RATING_LABELS[shown] : "Not rated"}
	</span>
</fieldset>
