<script lang="ts" generics="T extends string">
import ChevronDownIcon from "@lucide/svelte/icons/chevron-down";
import { type Snippet, tick } from "svelte";
import Popover from "#lib/components/popover.svelte";

type Props = {
	label: string;
	value: T;
	options: readonly T[];
	render: Snippet<[T]>;
	onChange: (value: T) => void;
};

let { label, value, options, render, onChange }: Props = $props();

const id = $props.id();
let open = $state(false);
let button: HTMLButtonElement;
let list = $state<HTMLElement>();

async function show() {
	open = true;
	await tick();
	list?.querySelector<HTMLElement>("[aria-selected=true]")?.focus();
}

function pick(option: T) {
	open = false;
	button.focus();
	onChange(option);
}

// Arrows, Home, End, and the first letter move the focus, as in a native select.
function moveFocus(e: KeyboardEvent & { currentTarget: HTMLElement }) {
	const items = [...e.currentTarget.children] as HTMLElement[];
	const current = items.indexOf(document.activeElement as HTMLElement);
	const target = {
		ArrowUp: items[current - 1],
		ArrowDown: items[current + 1],
		Home: items[0],
		End: items.at(-1),
	}[e.key];
	const letter =
		e.key.length === 1 && e.key !== " "
			? items.find((item) =>
					item.textContent
						?.trim()
						.toLowerCase()
						.startsWith(e.key.toLowerCase()),
				)
			: undefined;
	if (e.key.startsWith("Arrow") || target || letter) e.preventDefault();
	(target ?? letter)?.focus();
}
</script>

<div class="flex flex-col gap-2 font-medium">
	<span id="{id}-label">{label}</span>
	<Popover bind:open class="p-1">
		{#snippet trigger()}
			<button
				bind:this={button}
				id="{id}-button"
				type="button"
				class="field flex items-center justify-between gap-2 font-normal"
				aria-haspopup="listbox"
				aria-expanded={open}
				aria-labelledby="{id}-label {id}-button"
				onclick={() => (open ? (open = false) : show())}
				onkeydown={(e) => {
					if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
					e.preventDefault();
					show();
				}}
			>
				{@render render(value)}
				<ChevronDownIcon class="size-4 shrink-0 text-muted" />
			</button>
		{/snippet}
		<div
			bind:this={list}
			role="listbox"
			tabindex="-1"
			aria-labelledby="{id}-label"
			class="flex min-w-36 flex-col"
			onkeydown={moveFocus}
		>
			{#each options as option (option)}
				<button
					type="button"
					role="option"
					tabindex="-1"
					aria-selected={option === value}
					class="flex h-8 items-center rounded-sm px-2 -outline-offset-2 hover:bg-hover aria-selected:bg-selected"
					onclick={() => pick(option)}
				>
					{@render render(option)}
				</button>
			{/each}
		</div>
	</Popover>
</div>
