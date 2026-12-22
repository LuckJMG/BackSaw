<script lang="ts">
import { type EntryRating, RATING_LABELS } from "#lib/db.ts";

let { rating }: { rating: EntryRating } = $props();
</script>

<span
	class="inline-flex rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap"
	style:background="var(--rating-{rating}-fill)"
	style:color="var(--rating-{rating}-text)"
>
	{RATING_LABELS[rating]}
</span>
