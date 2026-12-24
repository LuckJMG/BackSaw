import type { CloseRequestedEvent } from "@tauri-apps/api/window";
import type { Change } from "./change-message.ts";
import { applyChange, reverted, undoStep } from "./changes.ts";
import { today } from "./dates.ts";
import {
	type DbEntry,
	type EntryInput,
	listEntries,
	updateEntries,
} from "./db.ts";
import { withoutEntries } from "./order.ts";
import { writeQueue } from "./writes.ts";

const UNDO_MS = 8000;
// The longest time that a closed window waits for the last save.
const CLOSE_WAIT_MS = 2000;

// One for all the backlogs, so that a change that did not save survives a visit to a different one.
const queue = writeQueue(updateEntries);

// For an import, which replaces every entry.
export const forgetUnsaved = () => queue.forgetAll();

// The entries of one open backlog. It saves each change and keeps the last one to undo it.
export class EntryStore {
	// Null until the entries load.
	entries = $state.raw<DbEntry[] | null>(null);
	error = $state<{ text: string; canRetry: boolean } | null>(null);
	// Fields that lost their value. It is apart from `error`, which goes away after a save.
	invalid = $state<string | null>(null);
	// The entries before the last change, and the field that changed.
	undo = $state<Change | null>(null);
	closed = false;
	// The user typed after the change to undo, so Ctrl+Z in a field takes back the text.
	typedAfter = false;

	#undoTimer: ReturnType<typeof setTimeout> | undefined;
	#closeWarned = false;

	// A change of an earlier visit goes first, and stays in sight if it fails again.
	async load(backlogId: number) {
		await this.flush();
		const stored = await listEntries(backlogId);
		this.entries = stored.map((e) => queue.unsavedOf(e.id) ?? e);
	}

	save(ids: number[], change: Partial<EntryInput>) {
		const { field, previous, next } = applyChange(
			this.entries ?? [],
			ids,
			change,
			today(),
		);
		if (previous.length === 0) return;
		// The editor of a review has its own undo, which does not take away the whole text.
		if (field !== "review")
			this.#offerUndo(undoStep(this.undo, { field, previous }));
		this.#write(next);
	}

	// Gives each entry its place in the ranking. The ones that are not in the list have none.
	saveRanking(ids: number[]) {
		const ranks = new Map(ids.map((id, i) => [id, i + 1]));
		const rankOf = (e: DbEntry) => ranks.get(e.id) ?? null;
		const previous = (this.entries ?? []).filter((e) => e.rank !== rankOf(e));
		if (previous.length === 0) return;
		this.#offerUndo({ previous, field: "rank" });
		this.#write(previous.map((e) => ({ ...e, rank: rankOf(e) })));
	}

	// Gives each entry of the map its new tags.
	saveTags(tags: ReadonlyMap<number, string[]>) {
		const previous = (this.entries ?? []).filter((e) => tags.has(e.id));
		if (previous.length === 0) return;
		this.#offerUndo({ previous, field: "tags" });
		this.#write(
			previous.map((e) => ({ ...e, tags: tags.get(e.id) ?? e.tags })),
		);
	}

	#offerUndo(undo: Change) {
		this.invalid = null;
		this.undo = undo;
		this.typedAfter = false;
		clearTimeout(this.#undoTimer);
		this.#undoTimer = setTimeout(() => (this.undo = null), UNDO_MS);
	}

	revert() {
		if (!this.undo) return;
		this.#write(reverted(this.undo, this.entries ?? []));
		this.undo = null;
	}

	// Takes away entries that the database does not have any more.
	forget(ids: number[]) {
		const before = new Set(this.entries);
		this.entries = withoutEntries(this.entries ?? [], ids);
		this.undo = null;
		queue.forget(ids);
		// A change that is not saved yet can still go after a deleted entry.
		queue.add(this.entries.filter((e) => !before.has(e)));
		this.flush();
	}

	#write(changed: DbEntry[]) {
		const byId = new Map(changed.map((e) => [e.id, e]));
		this.entries = (this.entries ?? []).map((e) => byId.get(e.id) ?? e);
		queue.add(changed);
		this.flush();
	}

	// Sends every change that is not saved yet. Gives false if one of them failed.
	async flush(problem = "Not saved"): Promise<boolean> {
		// The next failure is a different one, so a close must warn again.
		this.#closeWarned = false;
		const reason = await queue.flush();
		if (reason === null) {
			this.error = null;
			return true;
		}
		// The list keeps the change, so that the user does not lose the text.
		this.error = {
			text: `${problem}: ${reason}`,
			canRetry: true,
		};
		this.undo = null;
		return false;
	}

	async saveBeforeClose(e: CloseRequestedEvent) {
		const warned = this.#closeWarned;
		// A blur saves the field that the user edits.
		(document.activeElement as HTMLElement | null)?.blur();
		const saved = await Promise.race([
			this.flush("Not saved, close again to discard the change"),
			new Promise<boolean>((resolve) =>
				setTimeout(() => resolve(true), CLOSE_WAIT_MS),
			),
		]);
		// The first time, the user sees the error. The second time, the window closes.
		if (saved || warned) return;
		this.#closeWarned = true;
		e.preventDefault();
	}

	// Before the backlog goes away with all its entries.
	discard() {
		queue.forget((this.entries ?? []).map((e) => e.id));
		this.entries = null;
	}

	close() {
		this.closed = true;
		clearTimeout(this.#undoTimer);
		this.flush();
	}
}
