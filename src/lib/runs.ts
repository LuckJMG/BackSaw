import {
	type DbEntry,
	ENTRY_STATUSES,
	type EntryInterest,
	type EntryStatus,
	isEnded,
	type Run,
} from "./db";

// The fields of an entry that belong to its current run.
type CurrentRun = Pick<DbEntry, "status" | "started" | "ended" | "earlier">;

export function endedRuns(entry: DbEntry): Run[] {
	const { status, started, ended, rating, earlier } = entry;
	if (!isEnded(status)) return earlier;
	return [...earlier, { status, started, ended, rating }];
}

export function bestStatus(runs: Run[]): Run["status"] {
	return runs
		.map((run) => run.status)
		.reduce((a, b) =>
			ENTRY_STATUSES.indexOf(b) > ENTRY_STATUSES.indexOf(a) ? b : a,
		);
}

// A dropped replay does not take away what the user reached before.
export function shownStatus(entry: DbEntry): EntryStatus {
	return isEnded(entry.status) ? bestStatus(endedRuns(entry)) : entry.status;
}

// The user did not try a pending entry yet, unless it has an earlier run. An entry that
// went back to pending keeps the values that these rules hide.
export const hasRating = (entry: DbEntry) =>
	entry.status !== "pending" || entry.earlier.length > 0;
export const hasStarted = (entry: DbEntry) => entry.status !== "pending";

export const shownRating = (entry: DbEntry) =>
	hasRating(entry) ? entry.rating : null;
export const shownStarted = (entry: DbEntry) =>
	hasStarted(entry) ? entry.started : null;

// The interest helps to decide what to start, so an ended entry shows none.
export const shownInterest = (entry: DbEntry): EntryInterest | null =>
	isEnded(entry.status) ? null : entry.interest;

// The entry with the result of all its runs, also while the user runs it again.
export function asEnded(entry: DbEntry): DbEntry | null {
	const runs = endedRuns(entry);
	if (runs.length === 0) return null;
	const dates = runs.flatMap((run) => run.ended ?? []).toSorted();
	return { ...entry, status: bestStatus(runs), ended: dates.at(-1) ?? null };
}

// The new run waits as pending, because the user can want it for later.
export function newRun(entry: DbEntry): CurrentRun {
	return {
		earlier: endedRuns(entry),
		status: "pending",
		started: null,
		ended: null,
	};
}

// The opposite of newRun: the last earlier run is the current one again.
export function cancelRun(
	entry: DbEntry,
): (CurrentRun & Pick<DbEntry, "rating">) | null {
	const last = entry.earlier.at(-1);
	if (!last) return null;
	const { status, started, ended, rating } = last;
	return {
		earlier: entry.earlier.slice(0, -1),
		status,
		started,
		ended,
		// A run that the user added by hand can have none, which must not erase one.
		rating: rating ?? entry.rating,
	};
}
