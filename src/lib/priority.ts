import type { DbEntry, EntryInterest } from "./db";

const INTEREST_MULTIPLIER: Record<EntryInterest, number> = {
	neutral: 1.0,
	high: 1.2,
	low: 0.8,
};

export const hasPriority = (e: DbEntry) =>
	e.score !== null && e.duration !== null;

// Zero is the end of the order, because a score is always more than 0.
function priority(e: DbEntry): number {
	if (e.score === null || e.duration === null) return 0;
	return (e.score / e.duration) * INTEREST_MULTIPLIER[e.interest];
}

// The entries to start first come first.
export function byPriority(entries: DbEntry[]): DbEntry[] {
	return entries.toSorted((a, b) => priority(b) - priority(a));
}
