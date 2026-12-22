<script lang="ts">
import { type EntryRating, RATING_LABELS, RATING_VALUES } from "$lib/db";

type Props = {
	value: EntryRating | null;
	onChange: (value: EntryRating | null) => void;
};

let { value, onChange }: Props = $props();

const name = $props.id();
let hovered = $state<EntryRating | null>(null);
const shown = $derived(hovered ?? value);
// The ends have a solid fill, and the middle ones have a pale fill.
const color = $derived(
	shown &&
		`var(--rating-${shown}-${shown === 1 || shown === 7 ? "fill" : "text"})`,
);
</script>

<fieldset class="flex h-8 items-center gap-2">
	<legend class="sr-only">Rating</legend>
	<div class="flex" onpointerleave={() => (hovered = null)} role="presentation">
		{#each RATING_VALUES as step (step)}
			<label class="cursor-pointer py-3 pr-1" onpointerenter={() => (hovered = step)}>
				<input
					type="radio"
					class="peer sr-only"
					{name}
					value={step}
					checked={value === step}
					onchange={() => onChange(step)}
					aria-label={RATING_LABELS[step]}
				/>
				<span
					class="block h-2 w-4 rounded-xs outline-offset-2 outline-text peer-focus-visible:outline-2"
					style:background={shown && step <= shown ? color : "var(--step-empty)"}
				></span>
			</label>
		{/each}
	</div>
	<span class={shown ? "font-medium" : "text-muted"}>
		{shown ? RATING_LABELS[shown] : "Not rated"}
	</span>
	{#if value}
		<button type="button" class="btn btn-ghost ml-auto px-2" onclick={() => onChange(null)}>
			Clear
		</button>
	{/if}
</fieldset>
