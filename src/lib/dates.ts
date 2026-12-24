import { type EntryInput, type EntryStatus, isEnded } from "./db";

// A date is "2024", "2024-03", or "2024-03-15". The text order is the date order.
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

export function today(): string {
	const now = new Date();
	const [month, day] = [now.getMonth() + 1, now.getDate()].map((n) =>
		String(n).padStart(2, "0"),
	);
	return `${now.getFullYear()}-${month}-${day}`;
}

export function parseDate(text: string): string | null {
	const match = text
		.trim()
		.match(/^(\d{4})(?:[-/](\d{1,2})(?:[-/](\d{1,2}))?)?$/);
	if (!match) return null;
	const [year, month, day] = match.slice(1);
	const date = [year, month, day]
		.filter((part) => part !== undefined)
		.map((part) => part.padStart(2, "0"))
		.join("-");
	// Date moves a day that does not exist, such as February 31, to the next month.
	const real = new Date(
		Date.UTC(Number(year), Number(month ?? 1) - 1, Number(day ?? 1)),
	);
	return real.toISOString().startsWith(date) ? date : null;
}

export function formatDate(date: string): string {
	const [year, month, day] = date.split("-");
	return [day && Number(day), month && MONTHS[Number(month) - 1], year]
		.filter(Boolean)
		.join(" ");
}

// Null if the entry is out, or if the user already has it. A date without a day or a month is out from its first day,
// because the user can correct an entry that shows too early, but not one that stays hidden.
export function futureRelease(
	entry: Pick<EntryInput, "status" | "released" | "missing">,
	now: string,
): string | null {
	const { status, released, missing } = entry;
	const waits = status === "pending" && missing;
	return waits && released && released > now ? released : null;
}

// The dates of an entry after it changes to `status`.
export function datesAfter(
	entry: Pick<EntryInput, "status" | "started" | "ended">,
	status: EntryStatus,
	now: string,
	inGroup = false,
): Pick<EntryInput, "started" | "ended"> {
	// An entry that already ended without a date keeps it unknown.
	// The entries of a group did not all end today, so only the user knows the date.
	const isUnknown = isEnded(entry.status) || inGroup;
	const ended = entry.ended ?? (isUnknown ? null : now);
	// A start of today that goes back to pending was a mistake.
	const isMistake = status === "pending" && entry.started === now;
	const started = isMistake ? null : entry.started;
	return {
		started: started ?? (status === "active" ? now : null),
		ended: isEnded(status) ? ended : null,
	};
}

// The 42 days that a calendar shows for a month such as "2024-03". Weeks start on Monday.
export function monthGrid(month: string): string[] {
	const first = new Date(`${month}-01T00:00:00Z`);
	const offset = (first.getUTCDay() + 6) % 7;
	return Array.from({ length: 42 }, (_, i) => {
		const day = new Date(first);
		day.setUTCDate(1 - offset + i);
		return day.toISOString().slice(0, 10);
	});
}
