import { expect, test } from "bun:test";
import { formatScore, scoreDigits } from "./score";

test("a score never shows as zero", () => {
	expect(formatScore(9, 1)).toBe("9.0");
	expect(formatScore(8.333, 2)).toBe("8.33");
	expect(formatScore(0.001, 2)).toBe("0.001");
});

test("a list uses the decimals of its longest score, two at most", () => {
	expect(scoreDigits([])).toBe(0);
	expect(scoreDigits([9, null, 8.5])).toBe(1);
	expect(scoreDigits([9, 8.333])).toBe(2);
});
