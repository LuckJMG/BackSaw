<script lang="ts">
import DateField from "#lib/components/date-field.svelte";
import Select from "#lib/components/select.svelte";
import { ENTRY_REPEATS, type EntryInput, type EntryRepeats } from "#lib/db.ts";
import { canRepeat, REPEAT_LABELS } from "#lib/release.ts";

type Props = {
	label: string;
	date: string | null;
	repeats: EntryRepeats;
	onChange: (change: Partial<EntryInput>) => void;
};

let { label, date, repeats, onChange }: Props = $props();

// The new rhythm counts from the date in sight. `repeats` goes first, because it names the message.
const setRepeats = (repeats: EntryRepeats) =>
	onChange({ repeats, released: date });
</script>

<!-- The place of the second field stays empty without a date, so nothing moves when it appears. -->
<div class="col-span-full grid grid-cols-2 gap-4">
	<DateField {label} value={date} onChange={(released) => onChange({ released })} />
	{#if canRepeat(date)}
		<Select label="Repeats" value={repeats} options={ENTRY_REPEATS} onChange={setRepeats}>
			{#snippet render(repeats)}
				{REPEAT_LABELS[repeats]}
			{/snippet}
		</Select>
	{/if}
</div>
