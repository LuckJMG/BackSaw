import { expect, test } from "bun:test";
import { ensureSyntaxTree } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import {
	addressAtCursor,
	firstText,
	preview,
	reviewLanguage,
	toggleFormat,
} from "./markdown";

function editor(text: string): EditorState {
	// A bar is the cursor, and two bars are a selection.
	const [before, middle, after] = text.split("|");
	const doc = before + (middle ?? "") + (after ?? "");
	const anchor = before.length;
	const head = after === undefined ? anchor : anchor + middle.length;
	const state = EditorState.create({
		doc,
		selection: { anchor, head },
		extensions: [reviewLanguage],
	});
	ensureSyntaxTree(state, doc.length, 1000);
	return state;
}

// The text that the user sees. A widget shows as "•".
function seen(text: string, focused = true): string {
	const state = editor(text);
	const doc = state.doc.toString();
	let result = "";
	let position = 0;
	preview(state, focused).between(0, doc.length, (from, to, { spec }) => {
		if (from === to || spec.class) return;
		result += doc.slice(position, from) + (spec.widget ? "•" : "");
		position = to;
	});
	return result + doc.slice(position);
}

test("the marks show only where the cursor is", () => {
	expect(seen("a **b** and *c*|")).toBe("a b and *c*");
	expect(seen("a **b|** and *c*")).toBe("a **b** and c");
	expect(seen("a **b|** and *c*", false)).toBe("a b and c");
	expect(seen("|\n# T\n~~x~~ `y` \\*")).toBe("\nT\nx y *");
	expect(seen("# T|\nx")).toBe("# T\nx");
	expect(seen("|\n[a](https://b.c) [d]")).toBe("\na [d]");
});

test("lists, quotes, and lines", () => {
	expect(seen("|\n- a\n  - b\n1. c")).toBe("\n•a\n•b\n•c");
	expect(seen("-| a\n- b")).toBe("- a\n•b");
	expect(seen("|\n> a\n\n---")).toBe("\na\n\n•");
	expect(seen("|\n\n```\na\n```")).toBe("\n\n\na\n");
});

test("a line of dashes does not make a title of the text above", () => {
	expect(firstText("Text\n---\nmore")).toBe("Text");
});

test("a link opens only a web page", () => {
	const address = (text: string) => addressAtCursor(editor(text));
	expect(address("a [b|](https://c.d/e?f=1) g")).toBe("https://c.d/e?f=1");
	expect(address("a [b](https://c.d/e) |g")).toBe(null);
	expect(address("see https://c.d/|e.")).toBe("https://c.d/e");
	expect(address("<https://c.|d>")).toBe("https://c.d");
	expect(address("[b|](c.d/e)")).toBe("https://c.d/e");
	expect(address("www.c|.com")).toBe("https://www.c.com");
	expect(address("[b|](file:///etc/passwd)")).toBe(null);
	expect(address("[b|](javascript:alert)")).toBe(null);
	expect(address("a|@c.com")).toBe(null);
	expect(seen("|\n[a](file:///b) [e](https://c.d)")).toBe("\n[a](file:///b) e");
});

test("the format goes on and off", () => {
	const run = (text: string, bold: boolean) => {
		let state = editor(text);
		const toggle = bold
			? toggleFormat("StrongEmphasis", "**")
			: toggleFormat("Emphasis", "*");
		toggle({ state, dispatch: (t) => (state = t.state) });
		const { from, to } = state.selection.main;
		const doc = state.doc.toString();
		return from === to
			? `${doc.slice(0, from)}|${doc.slice(from)}`
			: `${doc.slice(0, from)}|${doc.slice(from, to)}|${doc.slice(to)}`;
	};
	expect(run("a |b| c", true)).toBe("a **|b|** c");
	expect(run("a **|b|** c", true)).toBe("a |b| c");
	expect(run("a **|b|** c", false)).toBe("a ***|b|*** c");
	expect(run("wo|rd", true)).toBe("**wo|rd**");
	expect(run("a |", true)).toBe("a **|**");
	expect(run("a **|**", true)).toBe("a |");
	expect(run("a **|**", false)).toBe("a ***|***");
	expect(run("a |b |c", true)).toBe("a **|b|** c");
});
