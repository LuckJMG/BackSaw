import { expect, test } from "bun:test";
import { firstSentence, reviewToStore } from "./text";

test("only the first sentence remains", () => {
	expect(firstSentence("Es corto. Y gracioso.")).toBe("Es corto.");
	expect(firstSentence("¿Por qué? No sé.")).toBe("¿Por qué?");
	expect(firstSentence("Un 8.5 para mí. Nada más.")).toBe("Un 8.5 para mí.");
	expect(firstSentence("\nSin punto\nOtra línea.")).toBe("Sin punto");
	expect(firstSentence("")).toBe("");
});

test("the format and the titles do not count", () => {
	expect(firstSentence("# 2019\n\nLo **dejé** ahí. Fin.")).toBe("Lo dejé ahí.");
	expect(firstSentence("- *Corto* y [bueno](https://a.b).\n- Otro")).toBe(
		"Corto y bueno.",
	);
	expect(firstSentence("# Solo un título")).toBe("Solo un título");
});

test("a template is not a review until the user changes it", () => {
	expect(reviewToStore("## Story", "## Story")).toBeNull();
	expect(reviewToStore("## Story\n\nGood", "## Story")).toBe(
		"## Story\n\nGood",
	);
	expect(reviewToStore(" ", "## Story")).toBe("");
	expect(reviewToStore(" ", null)).toBeNull();
});
