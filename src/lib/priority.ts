import { formatDate, futureRelease } from "./dates";
import type { DbEntry, EntryInterest } from "./db";

const INTEREST_MULTIPLIER: Record<EntryInterest, number> = {
	neutral: 1.0,
	high: 1.2,
	low: 0.8,
};

// What a pending entry waits for before it can have a position, or null if it has one.
// The date goes before the values, because the user does not need them until then.
export function whyUnranked(e: DbEntry, now: string): string | null {
	const release = futureRelease(e, now);
	if (release) return formatDate(release);
	const missing = [
		e.score === null && "score",
		e.duration === null && "duration",
	].filter(Boolean);
	return missing.length > 0 ? `No ${missing.join(" or ")}` : null;
}

// Zero is the end of the order, because a score is always more than 0.
function priority(e: DbEntry): number {
	if (e.score === null || e.duration === null) return 0;
	return (e.score / e.duration) * INTEREST_MULTIPLIER[e.interest];
}

// The entries to start first come first.
export function byPriority(entries: DbEntry[]): DbEntry[] {
	return entries.toSorted((a, b) => priority(b) - priority(a));
}
