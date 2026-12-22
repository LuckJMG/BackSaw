<script lang="ts">
import type { Snippet } from "svelte";
import DateField from "$lib/components/date-field.svelte";
import InterestLabel from "$lib/components/interest-label.svelte";
import RatingChip from "$lib/components/rating-chip.svelte";
import StatusLabel from "$lib/components/status-label.svelte";
import {
	ENTRY_INTERESTS,
	ENTRY_STATUSES,
	type EntryInterest,
	type EntryRating,
	type EntryStatus,
	RATING_VALUES,
} from "$lib/db";
import type { Filters } from "$lib/filters";

type Props = {
	filters: Filters;
	unit: string | null;
	onChange: (filters: Filters) => void;
};

let { filters, unit, onChange }: Props = $props();

const RATINGS: (EntryRating | null)[] = [null, ...RATING_VALUES];
const NUMBERS = $derived([
	{ key: "score", label: "Score" },
	{ key: "duration", label: unit ? `Duration (${unit})` : "Duration" },
] as const);
const DATES = [
	{ key: "started", label: "Started" },
	{ key: "ended", label: "Ended" },
	{ key: "added", label: "Added" },
] as const;

function toggle<T>(list: T[], item: T): T[] {
	return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}
</script>

{#snippet status(value: EntryStatus)}<StatusLabel status={value} />{/snippet}
{#snippet interest(value: EntryInterest)}<InterestLabel interest={value} />{/snippet}
{#snippet rating(value: EntryRating | null)}
	{#if value}<RatingChip rating={value} />{:else}Not rated{/if}
{/snippet}

{#snippet checks<T>(
	label: string,
	options: readonly T[],
	checked: T[],
	render: Snippet<[T]>,
	onToggle: (next: T[]) => void,
)}
	<div class="flex gap-2" role="group" aria-label={label}>
		<span class="w-24 shrink-0 py-1.5 text-muted" aria-hidden="true">{label}</span>
		<div class="flex flex-wrap gap-1">
			{#each options as option (option)}
				<label>
					<input
						type="checkbox"
						class="peer sr-only"
						checked={checked.includes(option)}
						onchange={() => onToggle(toggle(checked, option))}
					/>
					<span
						class="flex h-8 items-center rounded-md border border-transparent px-2 outline-offset-2 outline-text peer-checked:border-border peer-checked:bg-selected peer-focus-visible:outline-2 hover:bg-hover"
					>
						{@render render(option)}
					</span>
				</label>
			{/each}
		</div>
	</div>
{/snippet}

<div class="mb-4 flex flex-col gap-2 rounded-md border border-border p-4">
	{@render checks("Status", ENTRY_STATUSES, filters.status, status, (status) =>
		onChange({ ...filters, status }),
	)}
	{@render checks("Interest", ENTRY_INTERESTS, filters.interest, interest, (interest) =>
		onChange({ ...filters, interest }),
	)}
	{@render checks("Rating", RATINGS, filters.rating, rating, (rating) =>
		onChange({ ...filters, rating }),
	)}
	<div class="grid gap-x-8 gap-y-2 @2xl:grid-cols-2">
		{#each NUMBERS as { key, label } (key)}
			<div class="flex items-center gap-2">
				<span class="w-24 shrink-0 text-muted">{label}</span>
				{#each ["from", "to"] as const as end (end)}
					<input
						type="number"
						step="any"
						class="field placeholder:capitalize"
						aria-label="{label} {end}"
						placeholder={end}
						value={filters[key][end]}
						oninput={(e) => {
							const { value, valueAsNumber } = e.currentTarget;
							const bound = value === "" ? null : valueAsNumber;
							onChange({ ...filters, [key]: { ...filters[key], [end]: bound } });
						}}
					/>
				{/each}
			</div>
		{/each}
		{#each DATES as { key, label } (key)}
			<div class="flex items-center gap-2">
				<span class="w-24 shrink-0 text-muted">{label}</span>
				{#each ["from", "to"] as const as end (end)}
					<div class="min-w-0 flex-1">
						<DateField
							label="{label} {end}"
							labelHidden
							placeholder={end === "from" ? "From" : "To"}
							value={filters[key][end]}
							onChange={(date) =>
								onChange({ ...filters, [key]: { ...filters[key], [end]: date } })}
						/>
					</div>
				{/each}
			</div>
		{/each}
	</div>
</div>
