import { expect, test } from "bun:test";
import { besideGone, neighbor, pick, tabStop } from "./selection";

test("the step stops at the ends and needs the open entry in the list", () => {
	expect(neighbor([5, 3, 9], 3, 1)).toBe(9);
	expect(neighbor([5, 3, 9], 3, -1)).toBe(5);
	expect(neighbor([5, 3, 9], 9, 1)).toBeNull();
	expect(neighbor([5, 3, 9], 5, -1)).toBeNull();
	expect(neighbor([5, 3, 9], 7, -1)).toBeNull();
});

test("the focus goes to the next row that stays, or to the previous one", () => {
	expect(besideGone([5, 3, 9], [3])).toBe(9);
	expect(besideGone([5, 3, 9], [9])).toBe(3);
	expect(besideGone([5, 3, 9, 7], [3, 9])).toBe(7);
	expect(besideGone([5, 3, 9, 7], [3, 7])).toBe(9);
	expect(besideGone([5, 3], [5, 3])).toBeNull();
	expect(besideGone([5, 3], [8])).toBeNull();
});

test("a list with rows always has one row that Tab reaches", () => {
	expect(tabStop([5, 3, 9], 9, 3)).toBe(9);
	expect(tabStop([5, 3, 9], 7, 3)).toBe(3);
	expect(tabStop([5, 3, 9], null, 7)).toBe(5);
	expect(tabStop([], 9, 3)).toBeNull();
});

test("a range takes the new state of the last entry", () => {
	const ids = [5, 3, 9, 7];
	expect([...pick(new Set(), ids, 3, null)]).toEqual([3]);
	expect([...pick(new Set([3]), ids, 7, 3)]).toEqual([3, 9, 7]);
	expect([...pick(new Set([5, 3, 9, 7]), ids, 5, 9)]).toEqual([7]);
	// The first entry of the range can be gone after a filter.
	expect([...pick(new Set(), ids, 9, 1)]).toEqual([9]);
});
