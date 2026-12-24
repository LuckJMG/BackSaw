import type { Change } from "./change-message.ts";
import { datesAfter } from "./dates.ts";
import {
	type DbEntry,
	type EntryInput,
	type EntryStatus,
	isEnded,
} from "./db.ts";

type StatusFields = Pick<
	EntryInput,
	"started" | "ended" | "missing" | "repeats"
>;

// The fields that follow from a new status, for an entry that changes and for a new one.
export function afterStatus(
	entry: StatusFields & Pick<EntryInput, "status">,
	status: EntryStatus,
	now: string,
	isEndUnknown = false,
): StatusFields {
	return {
		...datesAfter(entry, status, now, isEndUnknown),
		// The user has what they started.
		missing: status === "pending" && entry.missing,
		// Nothing new comes out for the user after the end.
		repeats: isEnded(status) ? "never" : entry.repeats,
	};
}

// A change of several fields has the name of one of these: a new or a canceled run changes the
// runs, and a new rhythm also changes the date that it counts from.
const NAMING_FIELDS = ["earlier", "repeats"] as const;

// The entries that a change reaches, as they were and as they are after it.
export function applyChange(
	entries: DbEntry[],
	ids: number[],
	change: Partial<EntryInput>,
	now: string,
): Change & { next: DbEntry[] } {
	const field =
		NAMING_FIELDS.find((name) => name in change) ??
		(Object.keys(change)[0] as keyof EntryInput);
	const wanted = new Set(ids);
	const previous = entries.filter(
		(e) => wanted.has(e.id) && e[field] !== change[field],
	);
	const next = previous.map((e) => ({
		...e,
		...(change.status && afterStatus(e, change.status, now, ids.length > 1)),
		...change,
	}));
	return { field, previous, next };
}

// Several changes to one field in a row are one step to undo.
export function undoStep(last: Change | null, change: Change): Change {
	const key = ({ field, previous }: Change) =>
		[field, ...previous.map((e) => e.id)].join();
	return last && key(last) === key(change) ? last : change;
}

// The entries before the change. The user can write in a review after it, so the review stays.
export function reverted({ previous }: Change, entries: DbEntry[]): DbEntry[] {
	const reviews = new Map(entries.map((e) => [e.id, e.review]));
	return previous.map((e) => ({ ...e, review: reviews.get(e.id) ?? null }));
}
