import { formatDate } from "./dates";
import type { DbEntry, EntryInterest } from "./db";
import { futureRelease } from "./release";

const INTEREST_MULTIPLIER: Record<EntryInterest, number> = {
	neutral: 1.0,
	// The inverse of low and of what the user does not have, so that they cancel each other.
	high: 1.25,
	low: 0.8,
};

// What the user has goes first, unless the other one is worth more than 25% more.
const MISSING_MULTIPLIER = 0.8;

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
	// The two factors go first, because with the score a rounding error can break their tie.
	const factor =
		INTEREST_MULTIPLIER[e.interest] * (e.missing ? MISSING_MULTIPLIER : 1);
	return (e.score / e.duration) * factor;
}

// The entries to start first come first.
export function byPriority(entries: DbEntry[]): DbEntry[] {
	return entries.toSorted((a, b) => priority(b) - priority(a));
}
