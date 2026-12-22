import { type DbEntry, INTEREST_MULTIPLIER } from "./db";

function priority(e: DbEntry): number {
	return (e.score / e.duration) * INTEREST_MULTIPLIER[e.interest];
}

// The entries to start first come first.
export function byPriority(entries: DbEntry[]): DbEntry[] {
	return entries.toSorted((a, b) => priority(b) - priority(a));
}
