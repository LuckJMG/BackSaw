<script lang="ts" generics="T extends string">
import type { Snippet } from "svelte";

type Props = {
	label: string;
	// Only a screen reader gets the label.
	labelHidden?: boolean;
	value: T;
	options: readonly T[];
	render: Snippet<[T]>;
	// "track" joins the options with the full width. "grid" fills the width with rows of
	// ten, for options that are only a symbol.
	layout?: "wrap" | "track" | "grid";
	onChange?: (value: T) => void;
};

let {
	label,
	labelHidden = false,
	value = $bindable(),
	options,
	render,
	layout = "wrap",
	onChange,
}: Props = $props();

const name = $props.id();
</script>

<fieldset>
	<legend class={labelHidden ? "sr-only" : "mb-2 font-medium"}>{label}</legend>
	<div
		class={[
			layout === "track" && "flex gap-0.5 rounded-md bg-selected p-0.5",
			layout === "grid" && "grid grid-cols-10 gap-1",
			layout === "wrap" && "flex flex-wrap gap-1",
		]}
	>
		{#each options as option (option)}
			<label class={layout === "track" ? "flex-1" : undefined}>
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
						layout !== "wrap" && "justify-center",
						layout === "track"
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
