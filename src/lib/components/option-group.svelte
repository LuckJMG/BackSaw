<script lang="ts" generics="T extends string">
import type { Snippet } from "svelte";

type Props = {
	label: string;
	value: T;
	options: readonly T[];
	render: Snippet<[T]>;
	// Joins the options in one track with the full width.
	joined?: boolean;
	// Fills the width with rows of ten, for options that are only a symbol.
	grid?: boolean;
	onChange?: (value: T) => void;
};

let {
	label,
	value = $bindable(),
	options,
	render,
	joined = false,
	grid = false,
	onChange,
}: Props = $props();

const name = $props.id();
</script>

<fieldset>
	<legend class="mb-2 font-medium">{label}</legend>
	<div
		class={[
			joined && "flex gap-0.5 rounded-md bg-selected p-0.5",
			grid && "grid grid-cols-10 gap-1",
			!joined && !grid && "flex flex-wrap gap-1",
		]}
	>
		{#each options as option (option)}
			<label class={joined ? "flex-1" : undefined}>
				<input
					type="radio"
					class="peer sr-only"
					{name}
					value={option}
					bind:group={value}
					onchange={() => onChange?.(option)}
				/>
				<span
					class={[
						"flex items-center gap-1.5 px-2 outline-offset-2 outline-text peer-focus-visible:outline-2",
						(joined || grid) && "justify-center",
						joined
							? "h-7 rounded-sm font-medium text-muted hover:text-text peer-checked:bg-raised peer-checked:text-text peer-checked:shadow-xs"
							: "h-8 rounded-md border border-transparent peer-checked:border-border peer-checked:bg-selected hover:bg-hover",
					]}
				>
					{@render render(option)}
				</span>
			</label>
		{/each}
	</div>
</fieldset>
