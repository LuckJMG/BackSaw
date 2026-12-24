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
import {
	type Backlog,
	canUndoImport,
	exportBacklogs,
	importBacklogs,
	undoImport,
} from "#lib/db.ts";
import { errorText } from "#lib/errors.ts";
import { refocus } from "#lib/focus.ts";
import { loadMotion, MOTIONS, saveMotion } from "#lib/motion.ts";
import { applyTheme, loadTheme, THEMES } from "#lib/theme.ts";
import { version } from "../../../package.json";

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
let canUndo = $state(false);
let undoConfirmOpen = $state(false);
const id = $props.id();
let shortcutsNext = false;

$effect(() => {
	if (!open) return;
	error = null;
	exported = null;
	canUndoImport().then(
		(can) => (canUndo = can),
		// The rest of Settings works without this button.
		() => (canUndo = false),
	);
});

function noFileWindow(e: unknown): never {
	console.error(e);
	throw "The file window did not open, try again or restart BackSaw.";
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
		error = `Not exported: ${errorText(e)}`;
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
		error = `Not imported: ${errorText(e)}`;
	}
}

async function runImport() {
	const path = pendingImportPath;
	if (!path) return;
	await replaceAll("Not imported", async () => {
		const text = await readTextFile(path).catch((e) => {
			console.error(e);
			throw "BackSaw cannot open the file, choose a different one.";
		});
		return importBacklogs(text);
	});
}

async function replaceAll(problem: string, load: () => Promise<Backlog[]>) {
	error = null;
	exported = null;
	busy = true;
	try {
		onReplaced?.(await load());
		open = false;
	} catch (e) {
		error = `${problem}: ${errorText(e)}`;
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
		{#if canUndo}
			<button
				type="button"
				class="btn btn-outline col-span-full"
				disabled={busy}
				onclick={() => (undoConfirmOpen = true)}
			>
				Undo last import
			</button>
		{/if}
		<!-- It is always there, because a screen reader reads only a change inside it. -->
		<p role="status" class={exported ? "col-span-full text-muted wrap-anywhere" : "sr-only"}>
			{exported ? `Exported to ${exported}.` : ""}
		</p>
		{#if error}
			<p role="alert" class="col-span-full text-danger select-text wrap-anywhere">{error}</p>
		{/if}
	</div>
	<p class="text-xs text-muted select-text">BackSaw {version}</p>
</Modal>

<ConfirmDialog
	bind:open={importConfirmOpen}
	onConfirm={runImport}
	title="Replace all backlogs?"
	confirmLabel="Replace"
>
	The contents of
	<span class="italic font-medium">{pendingImportPath ?? "the selected file"}</span>
	will replace all your backlogs and their entries. To get them back, use "Undo last import" in
	Settings.
</ConfirmDialog>

<ConfirmDialog
	bind:open={undoConfirmOpen}
	onConfirm={() => replaceAll("Not undone", undoImport)}
	title="Undo the last import?"
	confirmLabel="Undo import"
>
	The backlogs that you had before the last import will replace the ones that you have now, with all
	the changes since then. To get these back, undo it again.
</ConfirmDialog>
