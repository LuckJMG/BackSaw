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

// The new rhythm counts from the date in sight.
const setRepeats = (repeats: EntryRepeats) =>
	onChange({ repeats, released: date });
</script>

<!-- Only a full date can repeat, and the disabled field keeps the row complete. -->
<div class="col-span-full grid grid-cols-2 gap-4">
	<DateField {label} value={date} onChange={(released) => onChange({ released })} />
	<Select label="Repeats" disabled={!canRepeat(date)} value={repeats} options={ENTRY_REPEATS} onChange={setRepeats}>
		{#snippet render(repeats)}
			{REPEAT_LABELS[repeats]}
		{/snippet}
	</Select>
</div>
