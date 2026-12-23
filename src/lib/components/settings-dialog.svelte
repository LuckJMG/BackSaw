<script lang="ts">
import DownloadIcon from "@lucide/svelte/icons/download";
import MonitorIcon from "@lucide/svelte/icons/monitor";
import MoonIcon from "@lucide/svelte/icons/moon";
import SunIcon from "@lucide/svelte/icons/sun";
import UploadIcon from "@lucide/svelte/icons/upload";
import { open as openFileDialog, save } from "@tauri-apps/plugin-dialog";
import { readTextFile } from "@tauri-apps/plugin-fs";
import ConfirmDialog from "#lib/components/confirm-dialog.svelte";
import Modal from "#lib/components/modal.svelte";
import OptionGroup from "#lib/components/option-group.svelte";
import { type Backlog, exportBacklogs, importBacklogs } from "#lib/db.ts";
import { errorText } from "#lib/errors.ts";
import { refocus } from "#lib/focus.ts";
import { loadMotion, MOTIONS, saveMotion } from "#lib/motion.ts";
import { applyTheme, loadTheme, THEMES } from "#lib/theme.ts";

type Props = {
	open?: boolean;
	onReplaced?: (backlogs: Backlog[]) => void;
	onShortcuts: () => void;
};

let { open = $bindable(false), onReplaced, onShortcuts }: Props = $props();

let theme = $state(loadTheme());
let motion = $state(loadMotion());
let busy = $state(false);
let error = $state<string | null>(null);
// The name of the file that the last export wrote.
let exported = $state<string | null>(null);
let exportButton: HTMLButtonElement;
let importConfirmOpen = $state(false);
let pendingImportPath = $state<string | null>(null);
const id = $props.id();
let shortcutsNext = false;

$effect(() => {
	if (open) exported = null;
});

function noFileWindow(e: unknown): never {
	console.error(e);
	throw "The window to choose a file did not open. Try again. If it does not work, close BackSaw and open it again.";
}

async function exportJson() {
	error = null;
	exported = null;
	busy = true;
	try {
		const path = await save({
			defaultPath: "backsaw.json",
			filters: [{ name: "JSON", extensions: ["json"] }],
		}).catch(noFileWindow);
		if (!path) return;
		await exportBacklogs(path);
		exported = path.split(/[\\/]/).at(-1) ?? path;
	} catch (e) {
		error = `The export was not saved. ${errorText(e)}`;
	} finally {
		busy = false;
		// The button was disabled during the export.
		refocus(() => exportButton);
	}
}

async function pickImportFile() {
	error = null;
	exported = null;
	try {
		const picked = await openFileDialog({
			filters: [{ name: "JSON", extensions: ["json"] }],
		}).catch(noFileWindow);
		if (!picked) return;
		pendingImportPath = picked;
		importConfirmOpen = true;
	} catch (e) {
		error = errorText(e);
	}
}

async function runImport() {
	if (!pendingImportPath) return;
	busy = true;
	try {
		const text = await readTextFile(pendingImportPath).catch((e) => {
			console.error(e);
			throw "BackSaw cannot read the file. Make sure that it exists and that you can open it, or choose a different file.";
		});
		const result = await importBacklogs(text);
		onReplaced?.(result);
		open = false;
	} catch (e) {
		error = `Nothing was imported, and your backlogs did not change. ${errorText(e)}`;
	} finally {
		busy = false;
	}
}
</script>

<Modal
	bind:open
	aria-labelledby={id}
	onClosed={() => {
		if (shortcutsNext) onShortcuts();
		shortcutsNext = false;
	}}
>
	<h2 {id} class="text-lg leading-none font-semibold">Settings</h2>
	<OptionGroup label="Theme" layout="track" bind:value={theme} options={THEMES} onChange={applyTheme}>
		{#snippet render(option)}
			{#if option === "system"}
				<MonitorIcon class="size-4" />
			{:else if option === "light"}
				<SunIcon class="size-4" />
			{:else}
				<MoonIcon class="size-4" />
			{/if}
			<span class="capitalize">{option}</span>
		{/snippet}
	</OptionGroup>
	<OptionGroup label="Animations" layout="track" bind:value={motion} options={MOTIONS} onChange={saveMotion}>
		{#snippet render(option)}
			<span class="capitalize">{option}</span>
		{/snippet}
	</OptionGroup>
	<div class="grid grid-cols-2 gap-2">
		<button
			type="button"
			class="btn btn-outline col-span-full"
			title="Keyboard shortcuts (?)"
			onclick={() => {
				shortcutsNext = true;
				open = false;
			}}
		>
			Keyboard shortcuts
		</button>
		<button type="button" class="btn btn-outline" disabled={busy} onclick={pickImportFile}>
			<DownloadIcon />
			Import
		</button>
		<button
			bind:this={exportButton}
			type="button"
			class="btn btn-outline"
			disabled={busy}
			onclick={exportJson}
		>
			<UploadIcon />
			Export
		</button>
		<!-- It is always there, because a screen reader reads only a change inside it. -->
		<p role="status" class={exported ? "col-span-full text-muted wrap-anywhere" : "sr-only"}>
			{exported ? `Exported to ${exported}.` : ""}
		</p>
		{#if error}
			<p role="alert" class="col-span-full text-danger select-text wrap-anywhere">{error}</p>
		{/if}
	</div>
</Modal>

<ConfirmDialog
	bind:open={importConfirmOpen}
	onConfirm={runImport}
	title="Replace all backlogs?"
	confirmLabel="Replace"
>
	All current backlogs and their entries will be permanently replaced with the contents of
	<span class="italic font-medium">{pendingImportPath ?? "the selected file"}</span>.
	<span class="font-bold">This cannot be undone.</span>
</ConfirmDialog>
