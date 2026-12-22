<script lang="ts">
import ChevronLeftIcon from "@lucide/svelte/icons/chevron-left";
import ChevronRightIcon from "@lucide/svelte/icons/chevron-right";
import ChevronsLeftIcon from "@lucide/svelte/icons/chevrons-left";
import ChevronsRightIcon from "@lucide/svelte/icons/chevrons-right";
import { untrack } from "svelte";
import { formatDate, monthGrid, today } from "$lib/dates";

type Props = {
	value: string | null;
	onPick: (date: string) => void;
};

let { value, onPick }: Props = $props();

const now = today();
// The month that the calendar shows, as "2024-03".
let shown = $state(
	untrack(() => {
		const [year, month = "01"] = (value ?? now).split("-");
		return `${year}-${month}`;
	}),
);
const year = $derived(shown.slice(0, 4));
const days = $derived(monthGrid(shown));
// One day takes part in the Tab order, and the arrows reach the others.
const tabStop = $derived(
	[value, now].find((day) => day && days.includes(day)) ?? `${shown}-01`,
);

function move(months: number) {
	const [y, m] = shown.split("-").map(Number);
	shown = new Date(Date.UTC(y, m - 1 + months, 1)).toISOString().slice(0, 7);
}

function moveFocus(e: KeyboardEvent & { currentTarget: HTMLElement }) {
	const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[
		e.key
	];
	if (!step) return;
	e.preventDefault();
	const items = [...e.currentTarget.querySelectorAll("button")];
	items[items.indexOf(e.target as HTMLButtonElement) + step]?.focus();
}
</script>

{#snippet arrow(Icon: typeof ChevronLeftIcon, label: string, months: number)}
	<button
		type="button"
		class="btn btn-ghost w-8 px-0"
		aria-label={label}
		title={label}
		onclick={() => move(months)}
	>
		<Icon />
	</button>
{/snippet}

<div class="flex items-center">
	{@render arrow(ChevronsLeftIcon, "Previous year", -12)}
	{@render arrow(ChevronLeftIcon, "Previous month", -1)}
	<span class="flex-1 text-center font-medium" aria-live="polite">{formatDate(shown)}</span>
	{@render arrow(ChevronRightIcon, "Next month", 1)}
	{@render arrow(ChevronsRightIcon, "Next year", 12)}
</div>
<div class="grid grid-cols-7 text-center text-xs text-muted" aria-hidden="true">
	{#each ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as day (day)}
		<span class="py-1">{day}</span>
	{/each}
</div>
<!-- svelte-ignore a11y_no_noninteractive_element_interactions (keys come from the buttons) -->
<div
	class="grid grid-cols-7 justify-items-center tabular-nums"
	role="group"
	aria-label="Days"
	onkeydown={moveFocus}
>
	{#each days as day (day)}
		<button
			type="button"
			tabindex={day === tabStop ? 0 : -1}
			class={[
				"size-8 rounded-md border",
				day === value
					? "border-transparent bg-text text-on-solid"
					: [
							"hover:bg-hover",
							day === now ? "border-border" : "border-transparent",
							!day.startsWith(shown) && "text-muted",
						],
			]}
			aria-label={formatDate(day)}
			aria-pressed={day === value}
			onclick={() => onPick(day)}
		>
			{Number(day.slice(8))}
		</button>
	{/each}
</div>
<div class="mt-1 flex justify-between border-t pt-1">
	{#each [{ label: `Only ${year}`, date: year }, { label: `Only ${formatDate(shown)}`, date: shown }, { label: "Today", date: now }] as option (option.label)}
		<button
			type="button"
			class="btn btn-ghost h-7 px-2 text-xs aria-pressed:bg-selected aria-pressed:text-text"
			aria-pressed={option.date === value}
			onclick={() => onPick(option.date)}
		>
			{option.label}
		</button>
	{/each}
</div>
