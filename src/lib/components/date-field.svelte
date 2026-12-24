<script lang="ts">
import CalendarIcon from "@lucide/svelte/icons/calendar";
import Calendar from "#lib/components/calendar.svelte";
import Popover from "#lib/components/popover.svelte";
import { parseDate } from "#lib/dates.ts";
import { refocus } from "#lib/focus.ts";

type Props = {
	label: string;
	// Hides the label from view, for a field whose place shows its meaning.
	labelHidden?: boolean;
	// Puts the label before the field, in one line.
	inline?: boolean;
	placeholder?: string;
	disabled?: boolean;
	value: string | null;
	onChange: (value: string | null) => void;
};

let {
	label,
	labelHidden = false,
	inline = false,
	placeholder = "YYYY-MM-DD",
	disabled = false,
	value,
	onChange,
}: Props = $props();

const id = $props.id();
let open = $state(false);
let input: HTMLInputElement;
let button: HTMLButtonElement;

function change() {
	const date = parseDate(input.value);
	if (input.value.trim() && !date)
		input.setCustomValidity(
			"Write a date that exists, such as 2024, 2024-03, or 2024-03-15.",
		);
	if (!input.reportValidity()) return;
	input.value = date ?? "";
	onChange(date);
}
</script>

<!-- A native date input does not accept a year alone. -->
<div
	class={[
		"min-w-0 gap-2 font-medium",
		inline ? "grid flex-1 grid-cols-[auto_minmax(0,1fr)] items-center" : "flex flex-col",
	]}
>
	<label for={id} class={labelHidden ? "sr-only" : undefined}>{label}</label>
	<Popover bind:open class="w-64 p-2">
		{#snippet trigger()}
			<input
				bind:this={input}
				{id}
				name="{label.toLowerCase().replace(/ date$/, '')} date"
				class="field pr-8 font-normal tabular-nums"
				{placeholder}
				{disabled}
				autocomplete="off"
				{value}
				oninput={() => input.setCustomValidity("")}
				onchange={change}
			/>
			<button
				bind:this={button}
				type="button"
				class="btn btn-ghost absolute top-0 right-0 w-8 px-0 -outline-offset-2"
				aria-label="Open calendar for {label}"
				aria-expanded={open}
				{disabled}
				onclick={() => (open = !open)}
			>
				<CalendarIcon />
			</button>
		{/snippet}
		<Calendar
			{value}
			onPick={(date) => {
				// A year or a month can be the final answer, or a step to the day.
				if (date.length === 10) {
					open = false;
					refocus(() => button);
				}
				input.value = date;
				input.setCustomValidity("");
				onChange(date);
			}}
		/>
	</Popover>
</div>
