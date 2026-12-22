import { expect, test } from "bun:test";
import { parseWidth } from "./panels";

test("a stored width stays in the limits, and a bad one gives the first width", () => {
	expect(parseWidth("sidebar", "250")).toBe(250);
	expect(parseWidth("sidebar", "10")).toBe(160);
	expect(parseWidth("entry", "9000")).toBe(720);
	expect(parseWidth("entry", null)).toBe(352);
	expect(parseWidth("sidebar", "wide")).toBe(208);
});
