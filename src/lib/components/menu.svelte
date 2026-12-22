<script lang="ts" generics="T extends string">
import { type Snippet, tick } from "svelte";
import type { HTMLButtonAttributes } from "svelte/elements";
import Popover from "#lib/components/popover.svelte";

type Props = {
	label: string;
	// The current option. Without it, the menu is only a set of actions.
	value?: T;
	options: readonly T[];
	render: Snippet<[T]>;
	onPick: (value: T) => void;
	// What the button shows.
	children: Snippet;
	triggerProps: HTMLButtonAttributes;
};

let { label, value, options, render, onPick, children, triggerProps }: Props =
	$props();

let open = $state(false);
let button: HTMLButtonElement;
let list = $state<HTMLElement>();

async function show() {
	open = true;
	await tick();
	const current = list?.querySelector<HTMLElement>("[aria-selected=true]");
	(current ?? (list?.firstElementChild as HTMLElement | null))?.focus();
}

function pick(option: T) {
	open = false;
	button.focus();
	onPick(option);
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

<Popover bind:open class="p-1">
	{#snippet trigger()}
		<button
			{...triggerProps}
			bind:this={button}
			type="button"
			aria-haspopup="listbox"
			aria-expanded={open}
			onclick={() => (open ? (open = false) : show())}
			onkeydown={(e) => {
				if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
				e.preventDefault();
				show();
			}}
		>
			{@render children()}
		</button>
	{/snippet}
	<div
		bind:this={list}
		role="listbox"
		tabindex="-1"
		aria-label={label}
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
