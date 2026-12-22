import { expect, test } from "bun:test";
import { keyName } from "./shortcuts";

const press = (key: string, held: string[] = []) => ({
	key,
	altKey: held.includes("alt"),
	ctrlKey: held.includes("ctrl"),
	metaKey: held.includes("meta"),
	shiftKey: held.includes("shift"),
});

test("the main modifier depends on the system, and others do not count", () => {
	expect(keyName(press("N", ["ctrl"]), false)).toBe("Mod+n");
	expect(keyName(press("n", ["meta"]), true)).toBe("Mod+n");
	expect(keyName(press("n", ["ctrl"]), true)).toBeNull();
	// AltGr on Windows holds both.
	expect(keyName(press("2", ["ctrl", "alt"]), false)).toBeNull();
	expect(keyName(press("z", ["ctrl", "shift"]), false)).toBeNull();
	// AZERTY needs Shift for the digits.
	expect(keyName(press("5", ["shift"]), false)).toBe("5");
	expect(keyName(press("1", ["ctrl", "shift"]), false)).toBe("Mod+1");
	expect(keyName(press("?", ["shift"]), false)).toBe("?");
	expect(keyName(press("Backspace"), true)).toBe("Delete");
	expect(keyName(press("Backspace"), false)).toBe("Backspace");
});
