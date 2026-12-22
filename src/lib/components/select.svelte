<script lang="ts" generics="T extends string">
import ChevronDownIcon from "@lucide/svelte/icons/chevron-down";
import type { Snippet } from "svelte";
import Menu from "#lib/components/menu.svelte";

type Props = {
	label: string;
	value: T;
	options: readonly T[];
	render: Snippet<[T]>;
	onChange: (value: T) => void;
};

let { label, value, options, render, onChange }: Props = $props();

const id = $props.id();
</script>

<div class="flex flex-col gap-2 font-medium">
	<span id="{id}-label">{label}</span>
	<Menu
		{label}
		{value}
		{options}
		{render}
		onPick={onChange}
		triggerProps={{
			id: `${id}-button`,
			class: "field flex items-center justify-between gap-2 font-normal",
			"aria-labelledby": `${id}-label ${id}-button`,
		}}
	>
		{@render render(value)}
		<ChevronDownIcon class="size-4 shrink-0 text-muted" />
	</Menu>
</div>
