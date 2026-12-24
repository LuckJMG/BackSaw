<script lang="ts">
import Checkbox from "#lib/components/checkbox.svelte";
import ReleaseFields from "#lib/components/release-fields.svelte";
import type { EntryInput } from "#lib/db.ts";

type Props = {
	entry: Pick<EntryInput, "missing" | "released" | "repeats">;
	onChange: (change: Partial<EntryInput>) => void;
};

let { entry, onChange }: Props = $props();
</script>

<div class="flex flex-col gap-3">
	<label class="flex items-center gap-2 self-start font-medium">
		<Checkbox bind:checked={() => !entry.missing, (checked) => onChange({ missing: !checked })} />
		I have it
	</label>
	{#if entry.missing}
		<ReleaseFields label="Release" date={entry.released} repeats={entry.repeats} {onChange} />
	{/if}
</div>
