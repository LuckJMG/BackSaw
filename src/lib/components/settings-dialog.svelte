<script lang="ts">
import DownloadIcon from "@lucide/svelte/icons/download";
import MonitorIcon from "@lucide/svelte/icons/monitor";
import MoonIcon from "@lucide/svelte/icons/moon";
import SunIcon from "@lucide/svelte/icons/sun";
import UndoIcon from "@lucide/svelte/icons/undo-2";
import UploadIcon from "@lucide/svelte/icons/upload";
import { open as openFileDialog, save } from "@tauri-apps/plugin-dialog";
import { readTextFile } from "@tauri-apps/plugin-fs";
import ConfirmDialog from "#lib/components/confirm-dialog.svelte";
import Logo from "#lib/components/logo.svelte";
import Modal from "#lib/components/modal.svelte";
import OptionGroup from "#lib/components/option-group.svelte";
import {
	type Backlog,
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
let choosing = $state(false);
let error = $state<string | null>(null);
// What the last export or undo did.
let done = $state<string | null>(null);
// What the last import did. It stays with its Undo until the user uses it or closes the app, because
// the user must leave Settings to look at the new backlogs.
let imported = $state<string | null>(null);
let importButton: HTMLButtonElement;
let exportButton: HTMLButtonElement;
let importConfirmOpen = $state(false);
let pendingImportPath = $state<string | null>(null);
let undoConfirmOpen = $state(false);
const id = $props.id();
let shortcutsNext = false;

$effect(() => {
	if (!open) return;
	error = null;
	done = null;
});

// On Linux, the file window does not block the window of the app, so `busy` must lock Settings.
async function choose(picked: Promise<string | null>) {
	choosing = true;
	try {
		return await picked;
	} catch (e) {
		console.error(e);
		throw "The file window did not open, try again or restart BackSaw.";
	} finally {
		choosing = false;
	}
}

async function exportJson() {
	error = null;
	done = null;
	busy = true;
	try {
		const path = await choose(
			save({
				title: "Export",
				defaultPath: "backsaw.json",
				filters: [{ name: "JSON", extensions: ["json"] }],
			}),
		);
		if (!path) return;
		await exportBacklogs(path);
		done = `Exported to ${path.split(/[\\/]/).at(-1) ?? path}.`;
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
	done = null;
	busy = true;
	try {
		pendingImportPath = await choose(
			openFileDialog({
				title: "Import",
				filters: [{ name: "JSON", extensions: ["json"] }],
			}),
		);
	} catch (e) {
		pendingImportPath = null;
		error = `Not imported: ${errorText(e)}`;
	} finally {
		busy = false;
	}
	// Before the question opens, because it gives the focus back when it closes.
	await refocus(() => importButton);
	importConfirmOpen = pendingImportPath !== null;
}

async function runImport() {
	const path = pendingImportPath;
	if (!path) return;
	await replaceAll("Not imported", async () => {
		const text = await readTextFile(path).catch((e) => {
			console.error(e);
			throw "BackSaw cannot open the file, choose a different one.";
		});
		const backlogs = await importBacklogs(text);
		imported = `Imported ${countOf(backlogs)}.`;
		return backlogs;
	});
}

async function runUndo() {
	await replaceAll("Not undone", async () => {
		const backlogs = await undoImport();
		imported = null;
		done = `Restored ${countOf(backlogs)}.`;
		return backlogs;
	});
}

const countOf = ({ length }: Backlog[]) =>
	`${length} ${length === 1 ? "backlog" : "backlogs"}`;

async function replaceAll(problem: string, load: () => Promise<Backlog[]>) {
	error = null;
	done = null;
	busy = true;
	try {
		onReplaced?.(await load());
	} catch (e) {
		error = `${problem}: ${errorText(e)}`;
	} finally {
		busy = false;
		// The used button was disabled, and "Undo" goes away.
		refocus(() => importButton);
	}
}
</script>

<Modal
	bind:open
	locked={busy}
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
	<button
		type="button"
		class="btn btn-outline"
		title="Keyboard shortcuts (?)"
		disabled={busy}
		onclick={() => {
			shortcutsNext = true;
			open = false;
		}}
	>
		Keyboard shortcuts
	</button>
	<div class="grid grid-cols-2 gap-2">
		<button
			bind:this={importButton}
			type="button"
			class="btn btn-outline"
			disabled={busy}
			onclick={pickImportFile}
		>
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
		<div role="status" class={imported || done || choosing ? "col-span-full text-muted" : "sr-only"}>
			{#if imported}
				<div class="flex items-center justify-between">
					{imported}
					<button
						type="button"
						class="btn btn-ghost -mr-3"
						disabled={busy}
						onclick={() => (undoConfirmOpen = true)}
					>
						<UndoIcon />
						Undo
					</button>
				</div>
			{/if}
			{#if choosing}
				<p class="py-1.5">Choose a file or cancel in the file window.</p>
			{/if}
			{#if done}
				<p class="py-1.5 wrap-anywhere">{done}</p>
			{/if}
		</div>
		{#if error}
			<p role="alert" class="col-span-full text-danger select-text wrap-anywhere">{error}</p>
		{/if}
	</div>
	<p class="flex items-center justify-center gap-1.5 text-xs text-muted">
		<Logo />
		<span class="select-text">BackSaw {version}</span>
	</p>
</Modal>

<ConfirmDialog
	bind:open={importConfirmOpen}
	onConfirm={runImport}
	title="Replace all backlogs?"
	confirmLabel="Replace"
>
	The contents of
	<span class="italic font-medium">{pendingImportPath ?? "the selected file"}</span>
	will replace all your backlogs and their entries. To get them back, use "Undo" in Settings before
	you close BackSaw.
</ConfirmDialog>

<ConfirmDialog
	bind:open={undoConfirmOpen}
	onConfirm={runUndo}
	title="Undo the import?"
	confirmLabel="Undo import"
>
	The backlogs that you had before the import will come back. The ones that you have now, with all the
	changes since then, will be lost. <span class="font-bold">This cannot be undone.</span>
</ConfirmDialog>
