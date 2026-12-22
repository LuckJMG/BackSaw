<script lang="ts">
import ChevronLeftIcon from "@lucide/svelte/icons/chevron-left";
import ChevronRightIcon from "@lucide/svelte/icons/chevron-right";
import MoreHorizontalIcon from "@lucide/svelte/icons/more-horizontal";
import { pageItems } from "#lib/pagination.ts";

type Props = {
	count: number;
	perPage: number;
	page: number;
};

let { count, perPage, page = $bindable(1) }: Props = $props();

const totalPages = $derived(Math.max(1, Math.ceil(count / perPage)));

// Arrow, Home and End keys move the focus between the buttons.
function moveFocus(e: KeyboardEvent & { currentTarget: HTMLElement }) {
	const buttons = [...e.currentTarget.querySelectorAll("button")];
	const current = buttons.indexOf(e.target as HTMLButtonElement);
	const next = {
		ArrowLeft: current - 1,
		ArrowRight: current + 1,
		Home: 0,
		End: buttons.length - 1,
	}[e.key];
	if (next === undefined) return;
	e.preventDefault();
	buttons[next]?.focus();
}
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (keys come from the buttons) -->
<nav aria-label="pagination" class="mx-auto mt-4 flex w-full justify-center" onkeydown={moveFocus}>
	<ul class="flex items-center gap-1">
		<li>
			<button
				type="button"
				class="btn btn-ghost pl-2"
				aria-label="Go to previous page"
				disabled={page <= 1}
				onclick={() => page--}
			>
				<ChevronLeftIcon />
				<span class="hidden sm:block">Previous</span>
			</button>
		</li>
		{#each pageItems(page, totalPages) as item, i (item ?? `gap-${i}`)}
			<li>
				{#if item === null}
					<span aria-hidden="true" class="flex size-8 items-center justify-center">
						<MoreHorizontalIcon class="size-4" />
					</span>
				{:else}
					<button
						type="button"
						class={["btn size-8 px-0", item === page ? "btn-outline" : "btn-ghost"]}
						aria-label="Page {item}"
						aria-current={item === page ? "page" : undefined}
						onclick={() => (page = item)}
					>
						{item}
					</button>
				{/if}
			</li>
		{/each}
		<li>
			<button
				type="button"
				class="btn btn-ghost pr-2"
				aria-label="Go to next page"
				disabled={page >= totalPages}
				onclick={() => page++}
			>
				<span class="hidden sm:block">Next</span>
				<ChevronRightIcon />
			</button>
		</li>
	</ul>
</nav>
