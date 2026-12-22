<script lang="ts">
import StatusIcon from "#lib/components/status-icon.svelte";
import type { EntryStatus } from "#lib/db.ts";

let { status }: { status: EntryStatus } = $props();
</script>

<span class="flex items-center gap-1.5 capitalize">
	<StatusIcon {status} />
	{status}
</span>
