<script lang="ts">
import PanelLeftIcon from "@lucide/svelte/icons/panel-left";
import PlusIcon from "@lucide/svelte/icons/plus";
import SettingsIcon from "@lucide/svelte/icons/settings";
import { onMount } from "svelte";
import BacklogDialog from "$lib/components/backlog-dialog.svelte";
import BacklogView from "$lib/components/backlog-view.svelte";
import SettingsDialog from "$lib/components/settings-dialog.svelte";
import { type Backlog, initDb, listBacklogs } from "$lib/db";

let backlogs = $state.raw<Backlog[] | null>(null);
let selectedId = $state(Number(localStorage.getItem("selectedBacklog")));
let sidebarOpen = $state(localStorage.getItem("sidebar") !== "hidden");
let addOpen = $state(false);
let settingsOpen = $state(false);

// The stored backlog can be gone after a delete or an import.
const selected = $derived(
	backlogs?.find((b) => b.id === selectedId) ?? backlogs?.[0],
);

onMount(async () => {
	await initDb();
	backlogs = await listBacklogs();
});

function select(id: number) {
	selectedId = id;
	localStorage.setItem("selectedBacklog", String(id));
}

function toggleSidebar() {
	sidebarOpen = !sidebarOpen;
	localStorage.setItem("sidebar", sidebarOpen ? "open" : "hidden");
}
</script>

{#snippet toggle()}
	<button
		type="button"
		class="btn btn-ghost w-8 px-0"
		aria-label="Toggle sidebar"
		title="Toggle sidebar"
		aria-expanded={sidebarOpen}
		onclick={toggleSidebar}
	>
		<PanelLeftIcon />
	</button>
{/snippet}

<div class="flex h-dvh">
	{#if sidebarOpen}
		<nav
			aria-label="Backlogs"
			class="flex w-52 shrink-0 flex-col gap-2 bg-app px-2 py-4"
		>
			{@render toggle()}
			<ul class="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
				{#each backlogs ?? [] as backlog (backlog.id)}
					<li>
						<button
							type="button"
							aria-current={backlog.id === selected?.id ? "page" : undefined}
							title={backlog.name}
							onclick={() => select(backlog.id)}
							class="btn btn-ghost w-full justify-start -outline-offset-2 aria-[current]:bg-nav-selected aria-[current]:text-text"
						>
							<span class="truncate">{backlog.name}</span>
						</button>
					</li>
				{/each}
			</ul>
			<button
				type="button"
				class="btn btn-ghost justify-start"
				onclick={() => (addOpen = true)}
			>
				<PlusIcon />
				New backlog
			</button>
			<button
				type="button"
				class="btn btn-ghost justify-start"
				onclick={() => (settingsOpen = true)}
			>
				<SettingsIcon />
				Settings
			</button>
		</nav>
	{:else}
		<div class="bg-app px-2 py-4">{@render toggle()}</div>
	{/if}

	{#if selected}
		{#key selected.id}
			<BacklogView
				backlog={selected}
				onChanged={(b) => {
					backlogs = (backlogs ?? []).map((x) => (x.id === b.id ? b : x));
				}}
				onDeleted={() => {
					backlogs = (backlogs ?? []).filter((x) => x.id !== selected.id);
				}}
			/>
		{/key}
	{:else if backlogs}
		<main class="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
			<h1 class="text-2xl font-semibold">Create your first backlog</h1>
			<p class="max-w-sm text-muted">
				Make one for each kind of thing that you want to get to, such as games, books, or
				movies.
			</p>
			<button type="button" class="btn btn-primary mt-4" onclick={() => (addOpen = true)}>
				<PlusIcon />
				New backlog
			</button>
		</main>
	{/if}
</div>

<BacklogDialog
	bind:open={addOpen}
	onSubmitted={(b) => {
		backlogs = [...(backlogs ?? []), b];
		select(b.id);
	}}
/>
<SettingsDialog bind:open={settingsOpen} onReplaced={(b) => (backlogs = b)} />
