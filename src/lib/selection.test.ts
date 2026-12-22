import { expect, test } from "bun:test";
import { neighbor } from "./selection";

test("the step stops at the ends and needs the open entry in the list", () => {
	expect(neighbor([5, 3, 9], 3, 1)).toBe(9);
	expect(neighbor([5, 3, 9], 3, -1)).toBe(5);
	expect(neighbor([5, 3, 9], 9, 1)).toBeNull();
	expect(neighbor([5, 3, 9], 5, -1)).toBeNull();
	expect(neighbor([5, 3, 9], 7, -1)).toBeNull();
});
