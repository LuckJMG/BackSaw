import { expect, test } from "bun:test";
import { byPriority, whyUnranked } from "./priority";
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

test("what the user does not have goes first only if it is much better", () => {
	const first = (score: number) =>
		byPriority([
			entry({ id: 1, score, missing: true }),
			entry({ id: 2, score: 7 }),
		])[0].id;
	expect(first(8)).toBe(2);
	expect(first(9)).toBe(1);
});

test("a high interest makes up for what the user does not have", () => {
	for (let duration = 1; duration <= 100; duration++) {
		const wanted = entry({ id: 1, duration, interest: "high", missing: true });
		const owned = entry({ id: 2, duration });
		// Equal entries keep the order of the list.
		expect(byPriority([wanted, owned])[0]).toBe(wanted);
		expect(byPriority([owned, wanted])[0]).toBe(owned);
	}
});

test("an entry without a score or a duration goes last", () => {
	const out = byPriority([
		entry({ id: 1, score: null }),
		entry({ id: 2, duration: null, interest: "high" }),
		entry({ id: 3, score: 1, duration: 100 }),
	]);
	expect(out.map((e) => e.id)).toEqual([3, 1, 2]);
});

test("says why an entry has no position", () => {
	const why = (over: Parameters<typeof entry>[0]) =>
		whyUnranked(entry(over), "2026-12-23");
	expect(why({})).toBeNull();
	expect(why({ released: "2026", missing: true })).toBeNull();
	expect(why({ score: null })).toBe("No score");
	expect(why({ duration: null })).toBe("No duration");
	expect(why({ score: null, duration: null })).toBe("No score or duration");
	expect(why({ score: null, released: "2027-03", missing: true })).toBe(
		"Mar 2027",
	);
});
