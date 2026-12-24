import { invoke } from "@tauri-apps/api/core";
import { commandError } from "./errors.ts";

// Every error that it throws is a text for the user.
async function call<T>(
	command: string,
	args?: Record<string, unknown>,
): Promise<T> {
	try {
		return await invoke<T>(command, args);
	} catch (e) {
		throw commandError(e);
	}
}

// The order is also the rank: the last one is the best result.
export const ENTRY_STATUSES = [
	"pending",
	"active",
	"dropped",
	"finished",
	"completed",
] as const;

export type EntryStatus = (typeof ENTRY_STATUSES)[number];

export const STATUS_LABELS: Record<EntryStatus, string> = {
	pending: "Pending",
	active: "In progress",
	dropped: "Dropped",
	finished: "Finished",
	completed: "Completed",
};

export const RUN_STATUSES = ["dropped", "finished", "completed"] as const;

export function isEnded(status: EntryStatus): status is Run["status"] {
	return (RUN_STATUSES as readonly EntryStatus[]).includes(status);
}

export const ENTRY_INTERESTS = ["low", "neutral", "high"] as const;

export type EntryInterest = (typeof ENTRY_INTERESTS)[number];

export const ENTRY_REPEATS = ["never", "week", "two-weeks", "month"] as const;

export type EntryRepeats = (typeof ENTRY_REPEATS)[number];

export const RATING_VALUES = [1, 2, 3, 4, 5, 6, 7] as const;

export type EntryRating = (typeof RATING_VALUES)[number];

export const RATING_LABELS: Record<EntryRating, string> = {
	1: "Blasphemy",
	2: "Horrible",
	3: "Bad",
	4: "Neutral",
	5: "Good",
	6: "Excellent",
	7: "Masterpiece",
};

// One time that the user went through an entry and ended it.
export type Run = {
	status: (typeof RUN_STATUSES)[number];
	started: string | null;
	ended: string | null;
	// The rating of the entry when the next run started.
	rating: EntryRating | null;
};

export type EntryInput = {
	title: string;
	rating: EntryRating | null;
	status: EntryStatus;
	// Null until the user knows it. Without both, the entry has no priority.
	score: number | null;
	duration: number | null;
	interest: EntryInterest;
	review: string | null;
	// A year, a year and a month, or a full date. See dates.ts.
	added: string | null;
	started: string | null;
	ended: string | null;
	// The runs before the current one. The last one is the newest. The other fields hold the current run.
	earlier: Run[];
	// The id of the entry that the user wants to end before this one. See order.ts.
	after: number | null;
	// The date when it comes out. If it repeats, the first one that the user wrote. See release.ts.
	released: string | null;
	repeats: EntryRepeats;
	// The user does not have it yet. The rows of Up next say "Don't have it".
	missing: boolean;
	// Who or what recommended it: a name, a link, or both. See recommender.ts.
	recommender: string | null;
	// Its place in the ranking of the backlog, with the best one first. See ranking.ts.
	rank: number | null;
};

export type DbEntry = EntryInput & { id: number };

export async function initDb() {
	await call("init_db");
}

export type BacklogInput = {
	name: string;
	unit: string | null;
	// A name from backlog-icon.svelte. Without it, the first letter is the symbol.
	icon: string | null;
	// Markdown that the review of an entry starts with.
	template: string | null;
	// The address of a search page, with "backsaw" where the title goes. See search-site.ts.
	site: string | null;
};

export type Backlog = BacklogInput & { id: number };

export async function listBacklogs(): Promise<Backlog[]> {
	return call<Backlog[]>("list_backlogs");
}

export async function addBacklog(input: BacklogInput): Promise<Backlog> {
	return call<Backlog>("add_backlog", { input });
}

export async function updateBacklog(
	id: number,
	input: BacklogInput,
): Promise<Backlog> {
	return call<Backlog>("update_backlog", { id, input });
}

export async function reorderBacklogs(ids: number[]): Promise<void> {
	await call("reorder_backlogs", { ids });
}

export async function deleteBacklog(id: number): Promise<void> {
	await call("delete_backlog", { id });
}

export async function listEntries(backlogId: number): Promise<DbEntry[]> {
	return call<DbEntry[]>("list_entries", { backlogId });
}

// The texts of all the backlogs, because one person can recommend in several.
export async function listRecommenders(): Promise<string[]> {
	return call<string[]>("list_recommenders");
}

export async function addEntry(
	backlogId: number,
	input: EntryInput,
): Promise<DbEntry> {
	return call<DbEntry>("add_entry", { backlogId, input });
}

// All of them change, or none.
export async function updateEntries(entries: DbEntry[]): Promise<void> {
	await call("update_entries", { entries });
}

export async function deleteEntries(ids: number[]): Promise<void> {
	await call("delete_entries", { ids });
}

export async function importBacklogs(json: string): Promise<Backlog[]> {
	return call<Backlog[]>("import_backlogs", { json });
}

export async function canUndoImport(): Promise<boolean> {
	return call<boolean>("can_undo_import");
}

export async function undoImport(): Promise<Backlog[]> {
	return call<Backlog[]>("undo_import");
}

export async function exportBacklogs(path: string): Promise<void> {
	await call("export_backlogs", { path });
}
