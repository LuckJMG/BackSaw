import type { DbEntry, Run } from "./db";
import { bestStatus, endedRuns } from "./runs";
import { sortEntries } from "./sort";

// What the user did with one entry in one year.
export type HistoryRow = {
	key: string;
	// The status, the end date, and the rating are the ones of that year.
	entry: DbEntry;
	// The positions of the runs of that year in endedRuns.
	runs: number[];
};

type HistoryYear = {
	// Null for the runs without an end date.
	year: string | null;
	rows: HistoryRow[];
};

const yearOf = (run: Pick<Run, "ended">) => run.ended?.slice(0, 4) ?? null;

function rowsOf(entry: DbEntry): HistoryRow[] {
	const runs = endedRuns(entry);
	return [...Map.groupBy(runs, yearOf)].map(([year, inYear]) => ({
		key: `${entry.id} ${year}`,
		runs: inYear.map((run) => runs.indexOf(run)),
		entry: {
			...entry,
			status: bestStatus(inYear),
			ended:
				inYear
					.map((run) => run.ended)
					.toSorted()
					.at(-1) ?? null,
			rating: inYear.at(-1)?.rating ?? null,
			// The review is the opinion of now, so only the last run shows it.
			review: inYear.at(-1) === runs.at(-1) ? entry.review : null,
		},
	}));
}

// The last year and the last date go first. Without a date, the last added entry goes first.
export function historyYears(entries: DbEntry[]): HistoryYear[] {
	const rows = new Map(
		entries
			.toReversed()
			.flatMap(rowsOf)
			.map((row) => [row.entry, row]),
	);
	const sorted = sortEntries([...rows.keys()], { key: "ended", desc: true });
	const years = Map.groupBy(sorted, yearOf);
	return [...years].map(([year, inYear]) => ({
		year,
		rows: inYear.flatMap((entry) => rows.get(entry) ?? []),
	}));
}

export function yearSummary({ rows }: HistoryYear): string {
	const dropped = rows.filter((row) => row.entry.status === "dropped").length;
	const total = `${rows.length} ${rows.length === 1 ? "entry" : "entries"}`;
	return dropped > 0 ? `${total}, ${dropped} dropped` : total;
}
