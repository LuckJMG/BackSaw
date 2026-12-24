<script lang="ts">
import PanelLeftIcon from "@lucide/svelte/icons/panel-left";
import PlusIcon from "@lucide/svelte/icons/plus";
import SettingsIcon from "@lucide/svelte/icons/settings";
import { onMount } from "svelte";
import BacklogDialog from "#lib/components/backlog-dialog.svelte";
import BacklogList from "#lib/components/backlog-list.svelte";
import BacklogView from "#lib/components/backlog-view.svelte";
import ErrorMessage from "#lib/components/error-message.svelte";
import ResizeHandle from "#lib/components/resize-handle.svelte";
import SettingsDialog from "#lib/components/settings-dialog.svelte";
import ShortcutsDialog from "#lib/components/shortcuts-dialog.svelte";
import {
	type Backlog,
	initDb,
	listBacklogs,
	reorderBacklogs,
} from "#lib/db.ts";
import { clearDrafts } from "#lib/drafts.ts";
import { forgetUnsaved } from "#lib/entry-store.svelte.ts";
import { errorText } from "#lib/errors.ts";
import { loadWidth, PANEL_MOTION } from "#lib/panels.ts";
import { shortcut } from "#lib/shortcuts.ts";

let backlogs = $state.raw<Backlog[] | null>(null);
let selectedId = $state(Number(localStorage.getItem("selectedBacklog")));
let sidebarOpen = $state(localStorage.getItem("sidebar") !== "hidden");
let sidebarWidth = $state(loadWidth("sidebar"));
let draggingSidebar = $state(false);
let loadError = $state<string | null>(null);
let error = $state<string | null>(null);
let addOpen = $state(false);
let settingsOpen = $state(false);
let shortcutsOpen = $state(false);

// The stored backlog can be gone after a delete or an import.
const selected = $derived(
	backlogs?.find((b) => b.id === selectedId) ?? backlogs?.[0],
);

async function load() {
	try {
		await initDb();
		backlogs = await listBacklogs();
		loadError = null;
	} catch (e) {
		loadError = errorText(e);
	}
}

onMount(load);

function select(id: number) {
	selectedId = id;
	localStorage.setItem("selectedBacklog", String(id));
}

async function saveOrder() {
	error = null;
	try {
		await reorderBacklogs((backlogs ?? []).map((b) => b.id));
	} catch (e) {
		error = `Order not saved: ${errorText(e)}`;
		// The list must show the order that the database has.
		backlogs = await listBacklogs();
	}
}

function toggleSidebar() {
	sidebarOpen = !sidebarOpen;
	localStorage.setItem("sidebar", sidebarOpen ? "open" : "hidden");
}
</script>

<svelte:window
	onkeydown={(e) => {
		if (shortcut(e) === "?") shortcutsOpen = true;
	}}
/>

{#if loadError}
	<main class="flex h-dvh flex-col items-center justify-center gap-2 p-8 text-center">
		<h1 class="text-2xl font-semibold">Your backlogs did not load</h1>
		<p class="max-w-xl text-balance wrap-anywhere whitespace-pre-line text-muted select-text">{loadError}</p>
		<button type="button" class="btn btn-primary mt-4" onclick={load}>Try again</button>
	</main>
{:else}
<div class="flex h-dvh">
	<!-- The symbols stay in place, and the closed sidebar covers only the text. -->
	<nav
		aria-label="Backlogs"
		class={[
			"flex shrink-0 flex-col gap-2 overflow-hidden bg-app px-2 py-4",
			!draggingSidebar && ["transition-[width]", PANEL_MOTION],
			sidebarOpen ? "w-(--sidebar)" : "w-12",
		]}
		style:--sidebar="min({sidebarWidth}px, 40vw)"
	>
		<button
			type="button"
			class="btn btn-ghost mb-4 w-8 px-0"
			aria-label="Toggle sidebar"
			title="Toggle sidebar"
			aria-expanded={sidebarOpen}
			onclick={toggleSidebar}
		>
			<PanelLeftIcon />
		</button>
		<BacklogList
			backlogs={backlogs ?? []}
			narrow={!sidebarOpen}
			selectedId={selected?.id}
			onSelect={select}
			onMove={(next) => {
				// Without a stored choice, the first backlog is open, and the first one can change.
				if (selected) select(selected.id);
				backlogs = next;
			}}
			onMoved={saveOrder}
		/>
		<div class={sidebarOpen ? "arrive" : "leave"}>
			<button
				type="button"
				class="btn btn-ghost w-full justify-start gap-2 overflow-hidden px-2"
				onclick={() => (addOpen = true)}
			>
				<PlusIcon />
				New backlog
			</button>
		</div>
		<button
			type="button"
			class="btn btn-ghost justify-start gap-2 overflow-hidden px-2"
			title="Settings"
			onclick={() => (settingsOpen = true)}
		>
			<SettingsIcon />
			<span class={sidebarOpen ? "arrive" : "leave"}>Settings</span>
		</button>
	</nav>
	{#if sidebarOpen}
		<div class="relative">
			<ResizeHandle
				panel="sidebar"
				label="Width of the sidebar"
				side="left"
				class="-left-1"
				bind:width={sidebarWidth}
				bind:dragging={draggingSidebar}
			/>
		</div>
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
				onLost={(id, reason) => {
					// After a delete or an import, the change has no backlog any more.
					const lost = backlogs?.find((b) => b.id === id);
					if (lost) error = `Last change in "${lost.name}" not saved: ${reason}`;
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
{/if}

<ErrorMessage bind:message={error} />
<BacklogDialog
	bind:open={addOpen}
	onSubmitted={(b) => {
		backlogs = [...(backlogs ?? []), b];
		select(b.id);
	}}
/>
<SettingsDialog
	bind:open={settingsOpen}
	onReplaced={(b) => {
		forgetUnsaved();
		clearDrafts();
		backlogs = b;
	}}
	onShortcuts={() => (shortcutsOpen = true)}
/>
<ShortcutsDialog bind:open={shortcutsOpen} />
