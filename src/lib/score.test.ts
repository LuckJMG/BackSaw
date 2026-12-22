import { expect, test } from "bun:test";
import { formatScore } from "./score";

test("a score never shows as zero", () => {
	expect(formatScore(9, 1)).toBe("9.0");
	expect(formatScore(8.333, 2)).toBe("8.33");
	expect(formatScore(0.001, 2)).toBe("0.001");
});
