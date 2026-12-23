<script lang="ts">
import Checkbox from "#lib/components/checkbox.svelte";

let { missing = $bindable() }: { missing: boolean } = $props();
</script>

<label class="flex items-center gap-2 self-start font-medium">
	<Checkbox bind:checked={() => !missing, (checked) => (missing = !checked)} />
	I have it
</label>
