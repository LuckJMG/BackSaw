import { expect, test } from "bun:test";
import { pageItems } from "./pagination";

test("pageItems", () => {
	expect(pageItems(1, 1)).toEqual([1]);
	expect(pageItems(3, 6)).toEqual([1, 2, 3, 4, 5, 6]);
	expect(pageItems(1, 10)).toEqual([1, 2, 3, 4, null, 10]);
	expect(pageItems(5, 10)).toEqual([1, null, 4, 5, 6, null, 10]);
	expect(pageItems(10, 10)).toEqual([1, null, 7, 8, 9, 10]);
});
