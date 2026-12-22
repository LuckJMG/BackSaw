<script lang="ts" generics="T extends string">
import type { Snippet } from "svelte";

type Props = {
	label: string;
	value: T;
	options: readonly T[];
	render: Snippet<[T]>;
	onChange?: (value: T) => void;
};

let { label, value = $bindable(), options, render, onChange }: Props = $props();

const name = $props.id();
</script>

<fieldset>
	<legend class="mb-2 font-medium">{label}</legend>
	<div class="flex flex-wrap gap-1">
		{#each options as option (option)}
			<label class="cursor-pointer">
				<input
					type="radio"
					class="peer sr-only"
					{name}
					value={option}
					bind:group={value}
					onchange={() => onChange?.(option)}
				/>
				<span
					class="flex h-8 items-center gap-1.5 rounded-md border border-transparent px-2.5 outline-offset-2 outline-text peer-checked:border-border peer-checked:bg-selected peer-focus-visible:outline-2 hover:bg-hover"
				>
					{@render render(option)}
				</span>
			</label>
		{/each}
	</div>
</fieldset>
