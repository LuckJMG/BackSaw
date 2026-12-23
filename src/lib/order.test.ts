import { expect, test } from "bun:test";
import type { DbEntry } from "./db";
import { nextTitle, Order, orderNews, withoutEntries } from "./order";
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

test("says what a new status did to the next entry", () => {
	const news = (status: DbEntry["status"], before = show()[0]) =>
		orderNews(show({ status }), before);
	expect(news("finished")).toBe('"T2" is now in Up next.');
	expect(news("dropped")).toBe('"T2" stays out of Up next.');
	expect(news("active")).toBeNull();
	expect(news("completed", show({ status: "finished" })[0])).toBeNull();
	expect(orderNews(show(), show({}, {}, { status: "active" })[2])).toBeNull();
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
