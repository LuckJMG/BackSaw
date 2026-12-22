<script lang="ts">
import CheckIcon from "@lucide/svelte/icons/check";
import MinusIcon from "@lucide/svelte/icons/minus";
import type { ClassValue } from "svelte/elements";

type Props = {
	checked: boolean;
	// Some of the options that this one stands for are on.
	partial?: boolean;
	// Only for a checkbox without a text next to it.
	label?: string;
	tabindex?: number;
	class?: ClassValue;
};

let {
	checked = $bindable(),
	partial = false,
	label,
	tabindex,
	class: className,
}: Props = $props();
</script>

<span class={["relative flex", className]}>
	<input
		type="checkbox"
		class="peer size-4 cursor-pointer appearance-none rounded-sm border border-muted bg-surface checked:border-text checked:bg-text indeterminate:border-text indeterminate:bg-text"
		aria-label={label}
		{tabindex}
		indeterminate={partial}
		bind:checked
	/>
	{#if partial}
		<MinusIcon class="pointer-events-none absolute inset-0.5 size-3 text-on-solid" strokeWidth={3} />
	{:else}
		<CheckIcon
			class="pointer-events-none absolute inset-0.5 hidden size-3 text-on-solid peer-checked:block"
			strokeWidth={3}
		/>
	{/if}
</span>
