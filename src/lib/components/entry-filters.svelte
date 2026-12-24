<script lang="ts">
import ChoiceGroup, { FEW_NAMES } from "#lib/components/choice-group.svelte";
import DateField from "#lib/components/date-field.svelte";
import InterestLabel from "#lib/components/interest-label.svelte";
import RatingChip from "#lib/components/rating-chip.svelte";
import StatusLabel from "#lib/components/status-label.svelte";
import {
	ENTRY_INTERESTS,
	ENTRY_STATUSES,
	type EntryInterest,
	type EntryRating,
	type EntryStatus,
	RATING_VALUES,
} from "#lib/db.ts";
import { type Filters, POSSESSIONS, type Possession } from "#lib/filters.ts";
import { recommenderKey } from "#lib/recommender.ts";

type Props = {
	filters: Filters;
	unit: string | null;
	recommenders: string[];
	tags: string[];
	onChange: (filters: Filters) => void;
};

let { filters, unit, recommenders, tags, onChange }: Props = $props();

const POSSESSION_LABELS: Record<Possession, string> = {
	yes: "Yes",
	no: "No",
	"not-out": "Not out yet",
};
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

const names = $derived(
	new Map(recommenders.map((name) => [recommenderKey(name), name])),
);
</script>

{#snippet status(value: EntryStatus)}<StatusLabel status={value} />{/snippet}
{#snippet interest(value: EntryInterest)}<InterestLabel interest={value} />{/snippet}
{#snippet possession(value: Possession)}{POSSESSION_LABELS[value]}{/snippet}
{#snippet rating(value: EntryRating | null)}
	<!-- A chip has its own padding, and the smaller margin keeps all of them in one line. -->
	{#if value}<span class="-mx-1 flex"><RatingChip rating={value} /></span>{:else}Not rated{/if}
{/snippet}

{#snippet recommender(key: string)}
	<span class="block max-w-48 truncate">{names.get(key)}</span>
{/snippet}
{#snippet tag(name: string)}
	<span class="block max-w-48 truncate">{name}</span>
{/snippet}

<div class="mb-4 flex flex-col gap-2 rounded-md border border-border p-4">
	<ChoiceGroup
		label="Status"
		options={ENTRY_STATUSES}
		choice={filters.status}
		render={status}
		onChoose={(status) => onChange({ ...filters, status })}
	/>
	<ChoiceGroup
		label="Interest"
		options={ENTRY_INTERESTS}
		choice={filters.interest}
		render={interest}
		onChoose={(interest) => onChange({ ...filters, interest })}
	/>
	<ChoiceGroup
		label="I have it"
		options={POSSESSIONS}
		choice={filters.possession}
		render={possession}
		onChoose={(possession) => onChange({ ...filters, possession })}
	/>
	<ChoiceGroup
		label="Rating"
		options={RATINGS}
		choice={filters.rating}
		render={rating}
		onChoose={(rating) => onChange({ ...filters, rating })}
	/>
	{#if tags.length > 0}
		<ChoiceGroup
			label="Tags"
			few={FEW_NAMES}
			options={tags}
			choice={filters.tags}
			render={tag}
			onChoose={(tags) => onChange({ ...filters, tags })}
		/>
	{/if}
	{#if recommenders.length > 0}
		<ChoiceGroup
			label="Recommended by"
			few={FEW_NAMES}
			options={[...names.keys()]}
			choice={filters.recommender}
			render={recommender}
			onChoose={(recommender) => onChange({ ...filters, recommender })}
		/>
	{/if}
	<div class="grid gap-x-8 gap-y-2 @2xl:grid-cols-2">
		{#each NUMBERS as { key, label } (key)}
			<div class="flex items-center gap-2">
				<span class="w-32 shrink-0 text-muted">{label}</span>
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
				<span class="w-32 shrink-0 text-muted">{label}</span>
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
