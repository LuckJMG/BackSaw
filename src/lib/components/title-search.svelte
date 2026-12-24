<script lang="ts">
import ExternalLinkIcon from "@lucide/svelte/icons/external-link";
import type { Snippet } from "svelte";
import { openLink } from "#lib/links.ts";
import { titleSearch } from "#lib/search-site.ts";

type Props = {
	// The search site of the backlog. Without one, only the field shows.
	site: string | null;
	title: string;
	// The field of the title.
	children: Snippet;
};

let { site, title, children }: Props = $props();

const search = $derived(titleSearch(site, title));
let error = $state<string | null>(null);
</script>

{#if search}
	<div class="relative [&>input]:pr-10">
		{@render children()}
		<button
			type="button"
			data-part="title-button"
			class="btn btn-ghost absolute inset-y-0 right-0 my-auto w-8 px-0 -outline-offset-2"
			aria-label="Search on {search.host}"
			title="Search on {search.host}"
			disabled={title.trim() === ""}
			onclick={async () => {
				error = null;
				error = await openLink(search.address);
			}}
		>
			<ExternalLinkIcon />
		</button>
	</div>
	{#if error}
		<p role="alert" class="text-sm text-danger">{error}</p>
	{/if}
{:else}
	{@render children()}
{/if}
