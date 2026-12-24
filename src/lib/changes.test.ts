import { expect, test } from "bun:test";
import type { Change } from "./change-message";
import { afterStatus, applyChange, reverted, undoStep } from "./changes";
import { entry } from "./test-entry";

const NOW = "2026-03-15";

test("a status takes away what does not apply to it any more", () => {
	const waiting = entry({ missing: true, repeats: "week" });
	const after = (status: "pending" | "active" | "finished") => {
		const { missing, repeats } = afterStatus(waiting, status, NOW);
		return { missing, repeats };
	};
	expect(after("pending")).toEqual({ missing: true, repeats: "week" });
	expect(after("active")).toEqual({ missing: false, repeats: "week" });
	expect(after("finished")).toEqual({ missing: false, repeats: "never" });
});

test("a change reaches only the entries that it makes different", () => {
	const entries = [
		entry({ id: 1, status: "finished" }),
		entry({ id: 2 }),
		entry({ id: 3 }),
	];
	const { field, previous, next } = applyChange(
		entries,
		[1, 2],
		{ status: "finished" },
		NOW,
	);
	expect(field).toBe("status");
	expect(previous).toEqual([entries[1]]);
	// The entries of a group did not all end today.
	expect(next).toEqual([entry({ id: 2, status: "finished" })]);
	const [alone] = applyChange(entries, [2], { status: "finished" }, NOW).next;
	expect(alone.ended).toBe(NOW);
});

test("a change of the runs has one name, and its own dates win", () => {
	const change = { status: "active", earlier: [], started: "2020" } as const;
	const { field, next } = applyChange(
		[entry()],
		[1],
		{ ...change, earlier: [] },
		NOW,
	);
	expect(field).toBe("earlier");
	expect(next[0].started).toBe("2020");
});

test("changes to one field in a row are one step to undo", () => {
	const first: Change = { field: "score", previous: [entry({ score: 1 })] };
	const second: Change = { field: "score", previous: [entry({ score: 2 })] };
	expect(undoStep(null, first)).toBe(first);
	expect(undoStep(first, second)).toBe(first);
	const otherField: Change = { ...second, field: "title" };
	expect(undoStep(first, otherField)).toBe(otherField);
	const otherEntry: Change = { field: "score", previous: [entry({ id: 2 })] };
	expect(undoStep(first, otherEntry)).toBe(otherEntry);
});

test("an undo keeps the review that the user wrote after the change", () => {
	const previous = [entry({ score: 1, review: "old" })];
	const now = [entry({ score: 2, review: "new" }), entry({ id: 2 })];
	expect(reverted({ field: "score", previous }, now)).toEqual([
		entry({ score: 1, review: "new" }),
	]);
});

test("a new rhythm gives its name to the change of its date", () => {
	const change = { released: "2026-04-01", repeats: "week" } as const;
	expect(applyChange([entry()], [1], change, NOW).field).toBe("repeats");
});
