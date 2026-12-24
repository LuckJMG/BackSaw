<script lang="ts">
import Popover from "#lib/components/popover.svelte";
import { listRecommenders } from "#lib/db.ts";
import { recommenderNames, withName, writtenName } from "#lib/recommender.ts";
import { searchTitles } from "#lib/search.ts";
import { isComposing } from "#lib/shortcuts.ts";

type Props = {
	value: string;
	// Runs when the user finishes, not with each letter.
	onChange?: (value: string) => void;
};

let { value = $bindable(), onChange }: Props = $props();

const id = $props.id();
let names = $state.raw<string[]>([]);
let wanted = $state(false);
// Before the user types, the list has every name.
let typed = $state(false);
// No name is current until the user goes to one, because the text can be a new name.
let current = $state(-1);

const name = $derived(writtenName(value));
const found = $derived(
	searchTitles(
		names.map((title) => ({ title })),
		typed ? name : "",
	)
		.map(({ title }) => title)
		.filter((title) => title !== name),
);
const open = $derived(wanted && found.length > 0);

async function load() {
	try {
		names = recommenderNames(await listRecommenders());
	} catch {
		// The field works without suggestions.
		names = [];
	}
}

function show() {
	if (!wanted) typed = false;
	wanted = true;
	current = -1;
}

function pick(name: string) {
	value = withName(value, name);
	wanted = false;
	onChange?.(value);
}

function onkeydown(e: KeyboardEvent) {
	if (isComposing(e)) return;
	const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
	if (step) {
		if (!open) show();
		// Above the first name, the text of the user is the current one again.
		current = Math.max(-1, Math.min(found.length - 1, current + step));
	} else if (e.key === "Enter" && open && current >= 0) pick(found[current]);
	else if (e.key === "Escape" && open) {
		// Escape closes only the list, not the panel or the dialog around it.
		e.stopPropagation();
		wanted = false;
	} else return;
	e.preventDefault();
}
</script>

<div class="col-span-full flex min-w-0 flex-col gap-2 font-medium">
	<label for={id}>Recommended by</label>
	<Popover bind:open={() => open, (open) => (wanted = open)} fill class="max-h-64 overflow-y-auto p-1">
		{#snippet trigger()}
			<input
				{id}
				class="field font-normal"
				name="recommender"
				role="combobox"
				aria-autocomplete="list"
				aria-expanded={open}
				aria-controls={open ? `${id}-list` : undefined}
				aria-activedescendant={open && current >= 0 ? `${id}-${current}` : undefined}
				placeholder="A name, a link, or both"
				autocomplete="off"
				bind:value
				onfocus={load}
				onclick={show}
				oninput={() => {
					show();
					typed = true;
				}}
				onchange={() => onChange?.(value)}
				onblur={() => (wanted = false)}
				{onkeydown}
			/>
		{/snippet}
		<div id="{id}-list" role="listbox" aria-label="Recommended by">
			{#each found as name, i (name)}
				<!-- The focus stays in the field, so that the user can continue to type. -->
				<button
					type="button"
					id="{id}-{i}"
					role="option"
					tabindex="-1"
					aria-selected={i === current}
					class="flex h-8 w-full items-center rounded-sm px-2 text-left hover:bg-hover aria-selected:bg-selected"
					{@attach (node) => {
						if (i === current) node.scrollIntoView({ block: "nearest" });
					}}
					onpointerdown={(e) => e.preventDefault()}
					onmousedown={(e) => e.preventDefault()}
					onclick={() => pick(name)}
				>
					<span class="truncate">{name}</span>
				</button>
			{/each}
		</div>
	</Popover>
</div>
