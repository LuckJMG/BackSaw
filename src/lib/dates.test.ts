import { expect, test } from "bun:test";
import {
	datesAfter,
	formatDate,
	futureRelease,
	monthGrid,
	parseDate,
} from "./dates";

const NOW = "2026-12-22";

test("a date can have only a year, or a year and a month", () => {
	expect(parseDate(" 2024 ")).toBe("2024");
	expect(parseDate("2024-3")).toBe("2024-03");
	expect(parseDate("2024/3/5")).toBe("2024-03-05");
	expect(parseDate("2024-02-29")).toBe("2024-02-29");
	for (const text of [
		"",
		"24",
		"2024-13",
		"2024-00",
		"2023-02-29",
		"March 2024",
	])
		expect(parseDate(text)).toBeNull();
});

test("a date shows only the parts that it has", () => {
	expect(["2024", "2024-03", "2024-03-05"].map(formatDate)).toEqual([
		"2024",
		"Mar 2024",
		"5 Mar 2024",
	]);
});

test("a status change sets the dates that are empty", () => {
	const pending = { status: "pending", started: null, ended: null } as const;
	expect(datesAfter(pending, "active", NOW)).toEqual({
		started: NOW,
		ended: null,
	});
	expect(datesAfter(pending, "finished", NOW)).toEqual({
		started: null,
		ended: NOW,
	});
	const active = { status: "active", started: "2025", ended: null } as const;
	expect(datesAfter(active, "dropped", NOW)).toEqual({
		started: "2025",
		ended: NOW,
	});
});

test("an entry that goes back to pending loses only a start of today", () => {
	const active = { status: "active", started: NOW, ended: null } as const;
	expect(datesAfter(active, "pending", NOW).started).toBeNull();
	const old = { ...active, started: "2025-03" };
	expect(datesAfter(old, "pending", NOW).started).toBe("2025-03");
});

test("a change between ended statuses does not invent a date", () => {
	const unknown = { status: "finished", started: null, ended: null } as const;
	expect(datesAfter(unknown, "completed", NOW).ended).toBeNull();
	const known = { ...unknown, ended: "2020" };
	expect(datesAfter(known, "completed", NOW).ended).toBe("2020");
	expect(datesAfter(known, "active", NOW).ended).toBeNull();
});

test("a change of several entries does not invent an end date", () => {
	const active = { status: "active", started: "2025", ended: null } as const;
	expect(datesAfter(active, "finished", NOW, true).ended).toBeNull();
	const known = { ...active, ended: "2020" };
	expect(datesAfter(known, "finished", NOW, true).ended).toBe("2020");
});

test("a calendar month starts on Monday and always has 6 weeks", () => {
	const march = monthGrid("2024-03");
	expect(march).toHaveLength(42);
	expect(march[0]).toBe("2024-02-26");
	expect(march[4]).toBe("2024-03-01");
	expect(monthGrid("2024-01")[0]).toBe("2024-01-01");
	expect(monthGrid("2024-12").at(-1)).toBe("2025-01-05");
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
