import { formatDate } from "./dates.ts";
import type { DbEntry, EntryInput, EntryRepeats } from "./db.ts";

const DAY_MS = 86_400_000;
// A date this far away needs its year.
const NEAR_DAYS = 300;
const WEEKDAYS =
	"Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" ");

export const REPEAT_LABELS: Record<EntryRepeats, string> = {
	never: "Never",
	week: "Every week",
	"two-weeks": "Every 2 weeks",
	month: "Every month",
};

// Only a full date can repeat, because the others have no day to count from.
export const canRepeat = (date: string | null) => date?.length === 10;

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

// Days from 1970, so that a change of the clock does not matter.
const toDays = (date: string) => Date.parse(date) / DAY_MS;
const fromDays = (days: number) =>
	new Date(days * DAY_MS).toISOString().slice(0, 10);

// A month without that day uses its last one.
function addMonths(date: string, count: number): string {
	const [year, month, day] = date.split("-").map(Number);
	const lastDay = new Date(Date.UTC(year, month + count, 0));
	lastDay.setUTCDate(Math.min(day, lastDay.getUTCDate()));
	return lastDay.toISOString().slice(0, 10);
}

// When something new of an active entry comes out, from today on. It counts from the date
// that the user wrote, so nothing has to save the next one.
export function nextRelease(
	entry: Pick<DbEntry, "status" | "released" | "repeats">,
	now: string,
): string | null {
	const { status, released, repeats } = entry;
	if (status !== "active" || !released) return null;
	if (released >= now) return released;
	if (repeats === "never" || !canRepeat(released)) return null;
	if (repeats === "month") {
		let count = 1;
		while (addMonths(released, count) < now) count++;
		return addMonths(released, count);
	}
	const step = repeats === "week" ? 7 : 14;
	const start = toDays(released);
	return fromDays(start + Math.ceil((toDays(now) - start) / step) * step);
}

export function sayRelease(date: string, now: string): string {
	if (!canRepeat(date)) return `New in ${formatDate(date)}`;
	const days = toDays(date) - toDays(now);
	if (days === 0) return "New today";
	if (days === 1) return "New tomorrow";
	if (days < 7) return `New ${WEEKDAYS[new Date(date).getUTCDay()]}`;
	const text = formatDate(date);
	return `New ${days < NEAR_DAYS ? text.replace(/ \d{4}$/, "") : text}`;
}
