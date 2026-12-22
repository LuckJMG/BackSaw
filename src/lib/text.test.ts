import { expect, test } from "bun:test";
import { firstSentence } from "./text";

test("only the first sentence remains", () => {
	expect(firstSentence("Es corto. Y gracioso.")).toBe("Es corto.");
	expect(firstSentence("¿Por qué? No sé.")).toBe("¿Por qué?");
	expect(firstSentence("Un 8.5 para mí. Nada más.")).toBe("Un 8.5 para mí.");
	expect(firstSentence("\nSin punto\nOtra línea.")).toBe("Sin punto");
	expect(firstSentence("")).toBe("");
});
