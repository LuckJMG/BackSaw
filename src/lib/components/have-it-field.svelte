<script lang="ts">
import Checkbox from "#lib/components/checkbox.svelte";
import DateField from "#lib/components/date-field.svelte";

type Props = {
	missing: boolean;
	released: string | null;
	onMissing: (missing: boolean) => void;
	onReleased: (released: string | null) => void;
};

let { missing, released, onMissing, onReleased }: Props = $props();
</script>

<!-- The height of the date, so that nothing below moves when it appears. -->
<div class="flex h-8 items-center gap-4">
	<label class="flex shrink-0 items-center gap-2 font-medium">
		<Checkbox bind:checked={() => !missing, (checked) => onMissing(!checked)} />
		I have it
	</label>
	{#if missing}
		<DateField label="Release" inline value={released} onChange={onReleased} />
	{/if}
</div>
