<script lang="ts">
import ChevronLeftIcon from "@lucide/svelte/icons/chevron-left";
import ChevronRightIcon from "@lucide/svelte/icons/chevron-right";
import { tick, untrack } from "svelte";
import { formatDate, monthGrid, today } from "#lib/dates.ts";

type Props = {
	value: string | null;
	// Each step gives a longer date: "2024", "2024-03", then "2024-03-15".
	onPick: (date: string) => void;
};

let { value, onPick }: Props = $props();

const YEARS = 12;
// `months` is how far the arrows move.
const VIEWS = {
	years: { columns: 3, months: YEARS * 12, up: null },
	months: { columns: 3, months: 12, up: "years" },
	days: { columns: 7, months: 1, up: "months" },
} as const;

const now = today();
let grid = $state<HTMLElement>();
let view = $state<keyof typeof VIEWS>(
	untrack(() => (!value ? "years" : value.length === 4 ? "months" : "days")),
);
// The month in view, as "2024-03". The other views use only its year.
let shown = $state(
	untrack(() => (value ? `${value}-01`.slice(0, 7) : now.slice(0, 7))),
);

const year = $derived(Number(shown.slice(0, 4)));
const firstYear = $derived(year - (year % YEARS));
const cells = $derived.by(() => {
	if (view === "days") return monthGrid(shown);
	return Array.from({ length: 12 }, (_, i) =>
		view === "years"
			? String(firstYear + i)
			: `${year}-${String(i + 1).padStart(2, "0")}`,
	);
});
const title = $derived(
	{
		years: `${firstYear} – ${firstYear + YEARS - 1}`,
		months: String(year),
		days: formatDate(shown),
	}[view],
);
// One cell takes part in the Tab order, and the arrows reach the others.
const tabStop = $derived(
	cells.find((cell) => value?.startsWith(cell)) ??
		cells.find((cell) => now.startsWith(cell)) ??
		cells.find((cell) => cell.startsWith(shown)) ??
		cells[0],
);

function move(direction: number) {
	const [y, m] = shown.split("-").map(Number);
	const months = direction * VIEWS[view].months;
	shown = new Date(Date.UTC(y, m - 1 + months, 1)).toISOString().slice(0, 7);
}

// The clicked element goes away, so the focus must move to the new view.
async function zoom(next: keyof typeof VIEWS) {
	view = next;
	await tick();
	grid?.querySelector<HTMLElement>("[tabindex='0']")?.focus();
}

function pick(cell: string) {
	onPick(cell);
	if (view === "days") return;
	shown = view === "years" ? `${cell}-01` : cell;
	zoom(view === "years" ? "months" : "days");
}

function moveFocus(e: KeyboardEvent) {
	const { columns } = VIEWS[view];
	const step = {
		ArrowLeft: -1,
		ArrowRight: 1,
		ArrowUp: -columns,
		ArrowDown: columns,
	}[e.key];
	if (!step) return;
	e.preventDefault();
	const items = [...(grid?.querySelectorAll("button") ?? [])];
	items[items.indexOf(e.target as HTMLButtonElement) + step]?.focus();
}
</script>

<div class="mb-1 flex items-center">
	<button
		type="button"
		class="btn btn-ghost w-8 px-0"
		aria-label="Previous"
		onclick={() => move(-1)}
	>
		<ChevronLeftIcon />
	</button>
	<div class="flex flex-1 justify-center font-medium" aria-live="polite">
		{#if view === "years"}
			{title}
		{:else}
			<button
				type="button"
				class="btn btn-ghost text-text"
				title={view === "days" ? "Show the months" : "Show the years"}
				onclick={() => zoom(view === "days" ? "months" : "years")}
			>
				{title}
			</button>
		{/if}
	</div>
	<button
		type="button"
		class="btn btn-ghost w-8 px-0"
		aria-label="Next"
		onclick={() => move(1)}
	>
		<ChevronRightIcon />
	</button>
</div>
<!-- All views have the same height, so that the calendar does not move. -->
{#key view}
	<div class="flex h-54 animate-pop-in flex-col tabular-nums">
		{#if view === "days"}
			<div class="grid h-6 grid-cols-7 items-center text-center text-xs text-muted" aria-hidden="true">
				{#each ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as day (day)}
					<span>{day}</span>
				{/each}
			</div>
		{/if}
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions (keys come from the buttons) -->
		<div
			bind:this={grid}
			class={["grid flex-1", view === "days" ? "grid-cols-7" : "grid-cols-3 gap-1"]}
			role="group"
			aria-label={title}
			onkeydown={moveFocus}
		>
			{#each cells as cell (cell)}
				<button
					type="button"
					tabindex={cell === tabStop ? 0 : -1}
					class={[
						"rounded-md border",
						value?.startsWith(cell)
							? "border-transparent bg-text text-on-solid"
							: [
									"hover:bg-hover",
									now.startsWith(cell) ? "border-border" : "border-transparent",
									view === "days" && !cell.startsWith(shown) && "text-muted",
								],
					]}
					aria-label={formatDate(cell)}
					aria-pressed={value?.startsWith(cell) ?? false}
					onclick={() => pick(cell)}
				>
					{view === "days" ? Number(cell.slice(8)) : formatDate(cell).split(" ")[0]}
				</button>
			{/each}
		</div>
	</div>
{/key}
<button type="button" class="btn btn-ghost mt-1 w-full" onclick={() => onPick(now)}>
	Today
</button>
