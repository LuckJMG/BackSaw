import { expect, test } from "bun:test";
import type { DbEntry } from "./db";
import {
	likelyFirst,
	nextTitle,
	Order,
	orderNews,
	withoutEntries,
} from "./order";
import { entry } from "./test-entry";

// Three seasons in order, and a film that goes after the first one.
const show = (...changes: Partial<DbEntry>[]) =>
	[
		{ id: 1, title: "T1" },
		{ id: 2, title: "T2", after: 1 },
		{ id: 3, title: "T3", after: 2 },
	].map((e, i) => entry({ ...e, ...changes[i] }));
const waiting = (entries: DbEntry[]) => {
	const order = new Order(entries);
	return entries.filter((e) => order.waitsFor(e)).map((e) => e.id);
};

test("an entry waits until the one before it is done", () => {
	expect(waiting(show())).toEqual([2, 3]);
	expect(waiting(show({ status: "active" }))).toEqual([2, 3]);
	expect(waiting(show({ status: "dropped" }))).toEqual([2, 3]);
	expect(waiting(show({ status: "finished" }))).toEqual([3]);
	// The user can start one before its turn.
	expect(waiting(show({}, { status: "active" }))).toEqual([3]);
});

test("a replay does not make the next one wait again", () => {
	const run = { started: null, ended: null, rating: null };
	const again = (status: "dropped" | "finished") =>
		show({ status: "active", earlier: [{ ...run, status }] });
	expect(waiting(again("finished"))).toEqual([3]);
	expect(waiting(again("dropped"))).toEqual([2, 3]);
});

test("counts what waits behind an entry", () => {
	const count = (entries: DbEntry[], id: number) =>
		new Order(entries).countWaiting(id);
	const film = entry({ id: 4, after: 1 });
	expect(count([...show(), film], 1)).toBe(3);
	expect(count(show(), 3)).toBe(0);
	expect(count(show({}, { status: "active" }), 1)).toBe(0);
});

test("an entry cannot go after itself or after one that follows it", () => {
	const ids = (id: number) => new Order(show()).candidates(id).map((e) => e.id);
	expect(ids(1)).toEqual([]);
	expect(ids(2)).toEqual([1]);
	expect(ids(3)).toEqual([1, 2]);
});

test("says what a change did to the next entry", () => {
	const news = (status: DbEntry["status"], before = show()) =>
		orderNews(show({ status }), [before[0]]);
	expect(news("finished")).toBe('"T2" is now in Up next.');
	expect(news("dropped")).toBe('"T2" stays out of Up next.');
	expect(news("active")).toBeNull();
	expect(news("completed", show({ status: "finished" }))).toBeNull();
	expect(news("pending", show({ status: "finished" }))).toBe(
		'"T2" is now out of Up next.',
	);
	expect(orderNews(show(), [show({}, {}, { status: "active" })[2]])).toBeNull();
});

test("a removed run can bring the next entry out of Up next", () => {
	const run = { started: null, ended: null, rating: null };
	const replay = show({ earlier: [{ ...run, status: "finished" }] });
	expect(orderNews(show(), [replay[0]])).toBe('"T2" is now out of Up next.');
	expect(orderNews(replay, [show()[0]])).toBe('"T2" is now in Up next.');
});

test("one message has the news of all the changed entries", () => {
	const two = (one: DbEntry["status"], other: DbEntry["status"]) => [
		...show({ status: one }),
		entry({ id: 4, title: "A1", status: other }),
		entry({ id: 5, title: "A2", after: 4 }),
	];
	const news = (now: DbEntry[], before: DbEntry[]) =>
		orderNews(now, [before[0], before[3]]);
	const pending = two("pending", "pending");
	expect(news(two("finished", "finished"), pending)).toBe(
		"2 entries are now in Up next.",
	);
	expect(news(two("dropped", "dropped"), pending)).toBe(
		"2 entries stay out of Up next.",
	);
	expect(news(two("dropped", "dropped"), two("finished", "active"))).toBe(
		'"T2" is now out of Up next. "A2" stays out of Up next.',
	);
	// The change itself ended T2, so only T3 is news.
	const done = { status: "finished" } as const;
	expect(orderNews(show(done, done), show().slice(0, 2))).toBe(
		'"T3" is now in Up next.',
	);
});

test("a deleted entry leaves the others in order", () => {
	const after = (ids: number[]) =>
		withoutEntries(show(), ids).map((e) => e.after);
	expect(after([2])).toEqual([null, 1]);
	expect(after([1, 2])).toEqual([null]);
	expect(after([3])).toEqual([null, 1]);
});

test("the next title has the next number", () => {
	expect(nextTitle("House T1")).toBe("House T2");
	expect(nextTitle("Season 09")).toBe("Season 10");
	expect(nextTitle("God of War")).toBe("God of War");
});

test("the entries of the same series go first", () => {
	const order = (title: string, others: string[]) =>
		likelyFirst(
			others.map((title) => ({ title })),
			title,
		).map((e) => e.title);
	expect(
		order("House T10", [
			"Akira",
			"House of Cards",
			"House T11",
			"House T2",
			"House T9",
		]),
	).toEqual(["House T9", "House T2", "House of Cards", "House T11", "Akira"]);
	expect(
		order("Severance T3", ["Arcane", "Severance", "Severance T2"]),
	).toEqual(["Severance T2", "Severance", "Arcane"]);
	expect(order("Hollow Knight: Silksong", ["Hades", "Hollow Knight"])).toEqual([
		"Hollow Knight",
		"Hades",
	]);
	expect(order("God of War 3", ["Akira", "God of War 2"])).toEqual([
		"God of War 2",
		"Akira",
	]);
	expect(order("Up 2", ["Akira", "Up"])).toEqual(["Up", "Akira"]);
});

test("titles that are not alike keep their order", () => {
	const others = ["Arcane", "The Stanley Parable", "The Witcher 3", "!!!"];
	for (const title of ["The Wire", "Cats", "", "???"])
		expect(
			likelyFirst(
				others.map((title) => ({ title })),
				title,
			).map((e) => e.title),
		).toEqual(others);
});
