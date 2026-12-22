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

// The dates of an entry after it changes to `status`.
export function datesAfter(
	entry: Pick<EntryInput, "status" | "started" | "ended">,
	status: EntryStatus,
	now: string,
): Pick<EntryInput, "started" | "ended"> {
	// An entry that already ended without a date keeps it unknown.
	const ended = entry.ended ?? (isEnded(entry.status) ? null : now);
	return {
		started: entry.started ?? (status === "active" ? now : null),
		ended: isEnded(status) ? ended : null,
	};
}
