import { expect, test } from "bun:test";
import type { EntryRepeats } from "./db";
import { futureRelease, nextRelease, sayRelease } from "./release";

const next = (released: string | null, repeats: EntryRepeats, now: string) =>
	nextRelease({ status: "active", released, repeats }, now);

test("a release repeats from the date that the user wrote", () => {
	expect(next("2026-12-27", "week", "2026-12-24")).toBe("2026-12-27");
	expect(next("2026-12-27", "week", "2026-12-27")).toBe("2026-12-27");
	expect(next("2026-12-27", "week", "2026-12-28")).toBe("2027-01-03");
	expect(next("2026-12-27", "two-weeks", "2026-12-28")).toBe("2027-01-10");
	expect(next("2024-02-22", "week", "2024-02-23")).toBe("2024-02-29");
});

test("a monthly release keeps its day after a short month", () => {
	expect(next("2027-01-31", "month", "2027-02-01")).toBe("2027-02-28");
	expect(next("2027-01-31", "month", "2027-03-01")).toBe("2027-03-31");
	expect(next("2026-12-05", "month", "2026-12-06")).toBe("2027-01-05");
	expect(next("2026-12-05", "month", "2028-01-05")).toBe("2028-01-05");
});

test("a release that does not repeat ends with its date", () => {
	expect(next("2026-12-24", "never", "2026-12-24")).toBe("2026-12-24");
	expect(next("2026-12-23", "never", "2026-12-24")).toBeNull();
	expect(next("2027-03", "week", "2026-12-24")).toBe("2027-03");
	expect(next("2026", "week", "2026-12-24")).toBeNull();
	expect(next(null, "week", "2026-12-24")).toBeNull();
});

test("only an active entry has a next release", () => {
	const released = "2026-12-27";
	for (const status of ["pending", "finished"] as const)
		expect(
			nextRelease({ status, released, repeats: "week" }, "2026-12-24"),
		).toBeNull();
});

test("says when the release is", () => {
	const say = (date: string) => sayRelease(date, "2026-12-24");
	expect(say("2026-12-24")).toBe("New today");
	expect(say("2026-12-25")).toBe("New tomorrow");
	expect(say("2026-12-30")).toBe("New Wednesday");
	expect(say("2026-12-31")).toBe("New 31 Dec");
	expect(say("2028-01-05")).toBe("New 5 Jan 2028");
	expect(say("2027-03")).toBe("New in Mar 2027");
});

test("an entry is out from the first day of its release date", () => {
	const release = (released: string | null, now: string) =>
		futureRelease({ status: "pending", released, missing: true }, now);
	expect(release("2027", "2026-12-31")).toBe("2027");
	expect(release("2027", "2027-01-01")).toBeNull();
	expect(release("2027-03", "2027-02-28")).toBe("2027-03");
	expect(release("2027-03", "2027-03-01")).toBeNull();
	expect(release("2027-03-05", "2027-03-05")).toBeNull();
	expect(release(null, "2026-12-31")).toBeNull();
	const released = "2027";
	for (const other of [
		{ status: "active", released, missing: true },
		{ status: "pending", released, missing: false },
	] as const)
		expect(futureRelease(other, "2026-12-31")).toBeNull();
});
