<script lang="ts">
import Checkbox from "#lib/components/checkbox.svelte";

let { checked = $bindable() }: { checked: boolean } = $props();
</script>

<label class="flex items-center gap-2 self-start">
	<Checkbox bind:checked />
	<span class="font-medium">To get</span>
	<span class="text-xs text-muted">Ranks lower until you have it</span>
</label>
