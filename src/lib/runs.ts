import {
	type DbEntry,
	ENTRY_STATUSES,
	type EntryStatus,
	isEnded,
	type Run,
} from "./db";

// The fields of an entry that belong to its current run.
type CurrentRun = Pick<DbEntry, "status" | "started" | "ended" | "earlier">;

// The text order of a date is its date order, and an unknown date goes first.
const lastDate = (run: Run) => run.ended ?? run.started ?? "";

function byLastDate(runs: Run[]): Run[] {
	return runs.toSorted((a, b) => (lastDate(a) < lastDate(b) ? -1 : 1));
}

export function endedRuns(entry: DbEntry): Run[] {
	const { status, started, ended, rating, earlier } = entry;
	if (!isEnded(status)) return earlier;
	return [
		...earlier,
		{ status: status as Run["status"], started, ended, rating },
	];
}

function bestStatus(runs: Run[]): Run["status"] {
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

// The entry as History shows it, also while the user runs it again.
export function asEnded(entry: DbEntry): DbEntry | null {
	const runs = endedRuns(entry);
	if (runs.length === 0) return null;
	const dates = runs.flatMap((run) => run.ended ?? []).toSorted();
	return { ...entry, status: bestStatus(runs), ended: dates.at(-1) ?? null };
}

export function startAgain(entry: DbEntry, now: string): CurrentRun {
	return {
		earlier: endedRuns(entry),
		status: "active",
		started: now,
		ended: null,
	};
}

// The opposite of startAgain: the last earlier run is the current one again.
export function cancelRun(entry: DbEntry): CurrentRun | null {
	const last = byLastDate(entry.earlier).at(-1);
	if (!last) return null;
	const { status, started, ended } = last;
	return {
		earlier: entry.earlier.filter((run) => run !== last),
		status,
		started,
		ended,
	};
}
