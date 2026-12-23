import { expect, spyOn, test } from "bun:test";
import { commandError, errorText } from "./errors";

test("only the texts of BackSaw reach the user", () => {
	const log = spyOn(console, "error").mockImplementation(() => {});
	expect(commandError({ text: "The disk is full." })).toBe("The disk is full.");
	expect(commandError("invalid args `entries`: expected i64")).toStartWith(
		"Something unexpected happened.",
	);
	expect(errorText("The disk is full.")).toBe("The disk is full.");
	expect(errorText(new TypeError("x is undefined"))).toStartWith(
		"Something unexpected happened.",
	);
	expect(log).toHaveBeenCalledTimes(2);
	log.mockRestore();
});
