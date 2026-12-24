<script lang="ts">
import StatusIcon from "#lib/components/status-icon.svelte";
import { type EntryStatus, STATUS_LABELS } from "#lib/db.ts";

let { status }: { status: EntryStatus } = $props();
</script>

<span class="flex items-center gap-1.5 whitespace-nowrap">
	<StatusIcon {status} />
	{STATUS_LABELS[status]}
</span>
