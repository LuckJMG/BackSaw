<script module lang="ts">
// The user can have many names and tags.
export const FEW_NAMES = 6;
</script>

<script lang="ts" generics="T">
import { type Snippet, tick, untrack } from "svelte";
import type { Choice } from "#lib/filters.ts";
import { moveBetweenButtons } from "#lib/focus.ts";

type Props = {
	label: string;
	// Only a screen reader gets the label.
	labelHidden?: boolean;
	options: readonly T[];
	choice: Choice<T>;
	render: Snippet<[T]>;
	// How many options show before the user asks for the rest.
	few?: number;
	onChoose: (choice: Choice<T>) => void;
};

let {
	label,
	labelHidden = false,
	options,
	choice,
	render,
	few = Number.POSITIVE_INFINITY,
	onChoose,
}: Props = $props();

const isChosen = (option: T) =>
	choice.include.includes(option) || choice.exclude.includes(option);
let all = $state(untrack(() => options.slice(few).some(isChosen)));
// A chosen option stays in sight, also when others are now in more entries.
const shown = $derived(
	all ? options : options.filter((option, i) => i < few || isChosen(option)),
);
// The option that Tab reaches: the last one with the focus.
let lastStop = $state(0);
const stop = $derived(Math.min(lastStop, shown.length - 1));

// The button disappears, so the focus goes to the first option that it showed.
async function showAll(button: HTMLElement) {
	const group = button.parentElement;
	const count = shown.length;
	all = true;
	await tick();
	group?.querySelectorAll("button")[count]?.focus();
}

// Each click goes to the next state: include, exclude, then no filter.
function next({ include, exclude }: Choice<T>, item: T): Choice<T> {
	const without = (list: T[]) => list.filter((x) => x !== item);
	if (include.includes(item))
		return { include: without(include), exclude: [...exclude, item] };
	if (exclude.includes(item)) return { include, exclude: without(exclude) };
	return { include: [...include, item], exclude };
}
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (keys come from the buttons) -->
<div class="flex gap-2" role="group" aria-label={label} onkeydown={moveBetweenButtons}>
	{#if !labelHidden}
		<span class="w-32 shrink-0 py-1.5 text-muted" aria-hidden="true">{label}</span>
	{/if}
	<div class="flex flex-wrap gap-1">
		{#each shown as option, i (option)}
			{const included = $derived(choice.include.includes(option))}
			{const excluded = $derived(choice.exclude.includes(option))}
			<button
				type="button"
				tabindex={i === stop ? 0 : -1}
				onfocus={() => (lastStop = i)}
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
		{#if shown.length < options.length}
			<button
				type="button"
				class="btn btn-ghost px-2"
				onclick={(e) => showAll(e.currentTarget)}
			>
				{options.length - shown.length} more
			</button>
		{/if}
	</div>
</div>
