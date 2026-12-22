<script lang="ts" generics="T extends string">
import type { Snippet } from "svelte";

type Props = {
	name: string;
	label: string;
	value: T;
	options: readonly T[];
	render: Snippet<[T]>;
};

let { name, label, value = $bindable(), options, render }: Props = $props();
</script>

<fieldset>
	<legend class="mb-2 text-sm leading-none font-medium select-none">{label}</legend>
	<div class="flex flex-wrap gap-1">
		{#each options as opt (opt)}
			<label class="relative cursor-pointer">
				<input type="radio" {name} value={opt} bind:group={value} class="peer sr-only" />
				<span class="flex rounded-4xl border border-transparent p-0.5 peer-checked:border-foreground/50 peer-checked:bg-muted peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50">
					{@render render(opt)}
				</span>
			</label>
		{/each}
	</div>
</fieldset>
