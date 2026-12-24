<script lang="ts">
import { type Snippet, tick } from "svelte";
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
import {
	type Choice,
	type Filters,
	POSSESSIONS,
	type Possession,
} from "#lib/filters.ts";
import { recommenderKey } from "#lib/recommender.ts";

type Props = {
	filters: Filters;
	unit: string | null;
	recommenders: string[];
	onChange: (filters: Filters) => void;
};

type ChoicesProps<T> = {
	label: string;
	options: readonly T[];
	choice: Choice<T>;
	render: Snippet<[T]>;
	onChoose: (choice: Choice<T>) => void;
	more?: Snippet;
};

let { filters, unit, recommenders, onChange }: Props = $props();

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

const FEW_NAMES = 6;
const names = $derived(
	new Map(recommenders.map((name) => [recommenderKey(name), name])),
);
const nameKeys = $derived([...names.keys()]);
let allNames = $state(hasHiddenChoice());
const shownKeys = $derived(allNames ? nameKeys : nameKeys.slice(0, FEW_NAMES));

function hasHiddenChoice(): boolean {
	const { include, exclude } = filters.recommender;
	return nameKeys
		.slice(FEW_NAMES)
		.some((key) => include.includes(key) || exclude.includes(key));
}

// The button disappears, so the focus goes to the first name that it showed.
async function showAllNames(button: HTMLElement) {
	const group = button.parentElement;
	allNames = true;
	await tick();
	group?.querySelectorAll("button")[FEW_NAMES]?.focus();
}

// The option of each group that Tab reaches: the last one with the focus.
const stops = $state<Record<string, number>>({});

// The arrows, Home, and End move the focus inside a group.
function moveFocus(e: KeyboardEvent & { currentTarget: HTMLElement }) {
	if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
	const buttons = [...e.currentTarget.querySelectorAll("button")];
	const current = buttons.indexOf(e.target as HTMLButtonElement);
	const next = {
		ArrowLeft: current - 1,
		ArrowRight: current + 1,
		Home: 0,
		End: buttons.length - 1,
	}[e.key];
	if (next === undefined) return;
	e.preventDefault();
	buttons[next]?.focus();
}

// Each click goes to the next state: include, exclude, then no filter.
function next<T>({ include, exclude }: Choice<T>, item: T): Choice<T> {
	const without = (list: T[]) => list.filter((x) => x !== item);
	if (include.includes(item))
		return { include: without(include), exclude: [...exclude, item] };
	if (exclude.includes(item)) return { include, exclude: without(exclude) };
	return { include: [...include, item], exclude };
}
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
{#snippet moreNames()}
	{#if shownKeys.length < nameKeys.length}
		<button
			type="button"
			class="btn btn-ghost px-2"
			onclick={(e) => showAllNames(e.currentTarget)}
		>
			{nameKeys.length - shownKeys.length} more
		</button>
	{/if}
{/snippet}

{#snippet choices<T>({ label, options, choice, render, onChoose, more }: ChoicesProps<T>)}
	{const stop = $derived(Math.min(stops[label] ?? 0, options.length - 1))}
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions (keys come from the buttons) -->
	<div class="flex gap-2" role="group" aria-label={label} onkeydown={moveFocus}>
		<span class="w-32 shrink-0 py-1.5 text-muted" aria-hidden="true">{label}</span>
		<div class="flex flex-wrap gap-1">
			{#each options as option, i (option)}
				{const included = $derived(choice.include.includes(option))}
				{const excluded = $derived(choice.exclude.includes(option))}
				<button
					type="button"
					tabindex={i === stop ? 0 : -1}
					onfocus={() => (stops[label] = i)}
					class={[
						"relative flex h-8 items-center rounded-md border px-2 hover:bg-hover",
						included || excluded ? "border-border" : "border-transparent",
						included && "bg-selected",
						// The line also crosses an option that has no text.
						excluded &&
							"after:absolute after:inset-x-1 after:top-1/2 after:h-px after:bg-text",
					]}
					title={included ? "Click to exclude" : excluded ? "Click to clear" : "Click to include"}
					onclick={() => onChoose(next(choice, option))}
				>
					{@render render(option)}
					{#if included || excluded}
						<span class="sr-only">{included ? "included" : "excluded"}</span>
					{/if}
				</button>
			{/each}
			{@render more?.()}
		</div>
	</div>
{/snippet}

<div class="mb-4 flex flex-col gap-2 rounded-md border border-border p-4">
	{@render choices({
		label: "Status",
		options: ENTRY_STATUSES,
		choice: filters.status,
		render: status,
		onChoose: (status) => onChange({ ...filters, status }),
	})}
	{@render choices({
		label: "Interest",
		options: ENTRY_INTERESTS,
		choice: filters.interest,
		render: interest,
		onChoose: (interest) => onChange({ ...filters, interest }),
	})}
	{@render choices({
		label: "I have it",
		options: POSSESSIONS,
		choice: filters.possession,
		render: possession,
		onChoose: (possession) => onChange({ ...filters, possession }),
	})}
	{@render choices({
		label: "Rating",
		options: RATINGS,
		choice: filters.rating,
		render: rating,
		onChoose: (rating) => onChange({ ...filters, rating }),
	})}
	{#if nameKeys.length > 0}
		{@render choices({
			label: "Recommended by",
			options: shownKeys,
			choice: filters.recommender,
			render: recommender,
			onChoose: (recommender) => onChange({ ...filters, recommender }),
			more: moreNames,
		})}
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
