import { expect, test } from "bun:test";
import { byPriority } from "./priority";
import { entry } from "./test-entry";

test("the best score per unit of duration goes first", () => {
	const out = byPriority([
		entry({ id: 1, score: 10, duration: 10 }),
		entry({ id: 2, score: 9, duration: 3 }),
		entry({ id: 3, score: 10, duration: 5 }),
	]);
	expect(out.map((e) => e.id)).toEqual([2, 3, 1]);
});

test("interest changes the order", () => {
	const out = byPriority([
		entry({ id: 1, interest: "low" }),
		entry({ id: 2, interest: "neutral" }),
		entry({ id: 3, interest: "high" }),
	]);
	expect(out.map((e) => e.id)).toEqual([3, 2, 1]);
});

test("an entry without a score or a duration goes last", () => {
	const out = byPriority([
		entry({ id: 1, score: null }),
		entry({ id: 2, duration: null, interest: "high" }),
		entry({ id: 3, score: 1, duration: 100 }),
	]);
	expect(out.map((e) => e.id)).toEqual([3, 1, 2]);
});
