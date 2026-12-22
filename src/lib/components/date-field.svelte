<script lang="ts">
import { parseDate } from "$lib/dates";

type Props = {
	label: string;
	value: string | null;
	onChange: (value: string | null) => void;
};

let { label, value, onChange }: Props = $props();

function change(input: HTMLInputElement) {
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
<label class="flex flex-col gap-2 font-medium">
	{label}
	<input
		class="field font-normal tabular-nums"
		placeholder="YYYY-MM-DD"
		autocomplete="off"
		{value}
		oninput={(e) => e.currentTarget.setCustomValidity("")}
		onchange={(e) => change(e.currentTarget)}
	/>
</label>
