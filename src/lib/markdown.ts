import { markdown } from "@codemirror/lang-markdown";
import { ensureSyntaxTree, syntaxTree } from "@codemirror/language";
import {
	EditorSelection,
	type EditorState,
	type Range,
	type StateCommand,
} from "@codemirror/state";
import {
	Decoration,
	type DecorationSet,
	type EditorView,
	ViewPlugin,
	type ViewUpdate,
	WidgetType,
} from "@codemirror/view";
import {
	Autolink,
	type MarkdownConfig,
	parser,
	Strikethrough,
} from "@lezer/markdown";

import { MOD } from "./shortcuts.ts";

// A review is prose, so the syntax that surprises in prose is out: a line of dashes
// that makes a title of the text above it, an indent that makes code, and HTML.
const REVIEW_SYNTAX: MarkdownConfig[] = [
	Strikethrough,
	Autolink,
	{
		remove: [
			"SetextHeading",
			"IndentedCode",
			"HTMLBlock",
			"HTMLTag",
			"LinkReference",
		],
	},
];

const reviewParser = parser.configure(REVIEW_SYNTAX);

type Tree = ReturnType<typeof reviewParser.parse>;
type Node = Tree["topNode"];
type Span = { from: number; to: number };

// Text that only gives format. It shows while the cursor is in `owner`.
type Mark = Span & { owner: Span };

const MARKED = [
	"Emphasis",
	"StrongEmphasis",
	"Strikethrough",
	"InlineCode",
	"FencedCode",
];

// The page that a link opens, or null if it is not a web page.
function addressOf(node: Node, text: string): string | null {
	// The address inside a link belongs to that link.
	const isInside = node.parent?.name === "Link";
	const url =
		node.name === "Link"
			? node.getChild("URL")
			: node.name === "URL" && !isInside && node;
	if (!url) return null;
	const written = text.slice(url.from, url.to).replace(/^<|>$/g, "");
	const isComplete = /^https?:\/\//i.test(written);
	// An address such as `www.example.com` has no protocol, and an email is not a page.
	if (!isComplete && /[:@]|^[/#.]/.test(written)) return null;
	const address = isComplete ? written : `https://${written}`;
	return URL.canParse(address) ? address : null;
}

function marksOf(node: Node, text: string): Mark[] {
	const owner = { from: node.from, to: node.to };
	const children = (name: string) => node.getChildren(name);
	if (MARKED.includes(node.name)) {
		return ["EmphasisMark", "StrikethroughMark", "CodeMark"]
			.flatMap(children)
			.map(({ from, to }) => ({ from, to, owner }));
	}
	if (node.name.startsWith("ATXHeading")) {
		return children("HeaderMark").map(({ from, to }) => {
			const spaces = /^[ \t]*/.exec(text.slice(to, node.to))?.[0].length ?? 0;
			return { from, to: to + spaces, owner };
		});
	}
	// Without an address, the brackets are only text.
	if (node.name === "Link" && addressOf(node, text)) {
		const [open, close] = children("LinkMark");
		return [
			{ from: open.from, to: open.to, owner },
			{ from: close.from, to: node.to, owner },
		];
	}
	if (node.name === "Escape")
		return [{ from: node.from, to: node.from + 1, owner }];
	return [];
}

// The tree of the whole text, or of the part that the parser reaches in 50 ms.
function fullTree(state: EditorState): Tree {
	return ensureSyntaxTree(state, state.doc.length, 50) ?? syntaxTree(state);
}

function nodesIn(tree: Tree, range: Span): Node[] {
	const nodes: Node[] = [];
	tree.iterate({ ...range, enter: (ref) => void nodes.push(ref.node) });
	return nodes;
}

// The first paragraph without its format, or the first title if there is no paragraph.
export function firstText(text: string): string {
	const tree = reviewParser.parse(text);
	const nodes = nodesIn(tree, { from: 0, to: text.length });
	const block =
		nodes.find((node) => node.name === "Paragraph") ??
		nodes.find((node) => node.name.startsWith("ATXHeading"));
	if (!block) return "";
	let result = "";
	let position = block.from;
	const marks = nodesIn(tree, block)
		.flatMap((node) => marksOf(node, text))
		.sort((a, b) => a.from - b.from);
	for (const { from, to } of marks) {
		result += text.slice(position, Math.max(position, from));
		position = Math.max(position, to);
	}
	return result + text.slice(position, block.to);
}

const HIDDEN = Decoration.replace({});
const INDENT = 1.5;

const TEXT_CLASSES: Record<string, string> = {
	Emphasis: "italic",
	StrongEmphasis: "font-semibold",
	Strikethrough: "line-through",
	InlineCode: "rounded-sm bg-selected px-1",
};

const LINE_CLASSES: Record<string, string> = {
	ATXHeading1: "text-xl font-semibold",
	ATXHeading2: "text-lg font-semibold",
	ATXHeading3: "font-semibold",
	ATXHeading4: "font-semibold",
	ATXHeading5: "font-semibold",
	ATXHeading6: "font-semibold",
	// CodeMirror sets its own padding outside the layers of Tailwind.
	Blockquote: "border-l-2 border-border pl-3! text-muted",
	FencedCode: "bg-selected px-2!",
};

class ListMarker extends WidgetType {
	constructor(readonly text: string) {
		super();
	}
	override eq(other: ListMarker) {
		return other.text === this.text;
	}
	toDOM() {
		const marker = document.createElement("span");
		marker.className = "inline-block text-muted indent-0";
		marker.style.width = `${INDENT}em`;
		marker.textContent = this.text;
		return marker;
	}
	override ignoreEvent() {
		return false;
	}
}

class Rule extends WidgetType {
	override eq() {
		return true;
	}
	toDOM() {
		const rule = document.createElement("span");
		rule.className = "inline-block w-full border-t border-border align-middle";
		return rule;
	}
	override ignoreEvent() {
		return false;
	}
}

// How the text looks. Only the marks that the cursor touches stay visible.
export function preview(state: EditorState, focused: boolean): DecorationSet {
	const tree = fullTree(state);
	const text = state.doc.toString();
	const decorations: Range<Decoration>[] = [];
	const isTouched = ({ from, to }: Span) =>
		focused && state.selection.ranges.some((r) => r.from <= to && r.to >= from);
	const replace = ({ from, to }: Span, decoration = HIDDEN) => {
		// The view does not allow a plugin to replace a line break.
		if (from < to && !text.slice(from, to).includes("\n"))
			decorations.push(decoration.range(from, to));
	};

	for (const node of nodesIn(tree, { from: 0, to: text.length })) {
		const { name, from, to } = node;
		const address = addressOf(node, text);
		if (address)
			decorations.push(
				Decoration.mark({
					class: "underline underline-offset-2",
					attributes: {
						"data-address": address,
						title: `${MOD}+click to open ${address}`,
					},
				}).range(from, to),
			);
		if (TEXT_CLASSES[name] && from < to)
			decorations.push(
				Decoration.mark({ class: TEXT_CLASSES[name] }).range(from, to),
			);
		if (LINE_CLASSES[name]) {
			const line = Decoration.line({ class: LINE_CLASSES[name] });
			const last = state.doc.lineAt(to).number;
			for (let n = state.doc.lineAt(from).number; n <= last; n++)
				decorations.push(line.range(state.doc.line(n).from));
		}
		for (const mark of marksOf(node, text))
			if (!isTouched(mark.owner)) replace(mark);

		const line = state.doc.lineAt(from);
		if (name === "QuoteMark" && !isTouched(line))
			replace({ from, to: text[to] === " " ? to + 1 : to });
		if (name === "HorizontalRule" && !isTouched(line))
			replace({ from, to }, Decoration.replace({ widget: new Rule() }));
		if (name === "ListMark") {
			let depth = 0;
			for (let p = node.parent; p; p = p.parent)
				if (p.name === "ListItem") depth++;
			// The lines of a long item align with its text, not with its marker.
			const style = `padding-left:${depth * INDENT}em;text-indent:-${INDENT}em`;
			decorations.push(
				Decoration.line({ attributes: { style } }).range(line.from),
			);
			const before = text.slice(line.from, from);
			const start = line.from + before.trimEnd().length;
			if (text[to] === " " && !isTouched({ from: start, to })) {
				const marker = /\d/.test(text[from]) ? text.slice(from, to) : "•";
				replace(
					{ from: start, to: to + 1 },
					Decoration.replace({ widget: new ListMarker(marker) }),
				);
			}
		}
	}
	return Decoration.set(decorations, true);
}

const livePreview = ViewPlugin.fromClass(
	class {
		decorations: DecorationSet;
		constructor(view: EditorView) {
			this.decorations = preview(view.state, view.hasFocus);
		}
		update({ docChanged, selectionSet, focusChanged, view }: ViewUpdate) {
			if (docChanged || selectionSet || focusChanged)
				this.decorations = preview(view.state, view.hasFocus);
		}
	},
	{ decorations: (plugin) => plugin.decorations },
);

// The page of the link at the cursor.
export function addressAtCursor(state: EditorState): string | null {
	const tree = fullTree(state);
	const { from, to } = state.selection.main;
	const text = state.doc.toString();
	for (const node of nodesIn(tree, { from, to })) {
		const address = addressOf(node, text);
		if (address) return address;
	}
	return null;
}

// Adds the format to the selection or to the word at the cursor, or takes it away.
export function toggleFormat(
	name: "Emphasis" | "StrongEmphasis",
	mark: string,
): StateCommand {
	return ({ state, dispatch }) => {
		const tree = fullTree(state);
		const change = state.changeByRange((range) => {
			const word = range.empty ? state.wordAt(range.head) : null;
			const selected = word ?? range;
			// A space next to a mark stops it from being a mark.
			const raw = state.sliceDoc(selected.from, selected.to);
			const from = selected.from + raw.length - raw.trimStart().length;
			const to = Math.max(
				from,
				selected.to - (raw.length - raw.trimEnd().length),
			);
			const existing = nodesIn(tree, { from, to }).find(
				(node) => node.name === name && node.from <= from && node.to >= to,
			);
			// Marks without text between them are not in the tree.
			const [stars] = /\**$/.exec(
				state.sliceDoc(state.doc.lineAt(from).from, from),
			) ?? [""];
			const isEmptyFormat =
				from === to &&
				(mark.length === 1 ? stars.length % 2 === 1 : stars.length >= 2) &&
				state.sliceDoc(to, to + mark.length) === mark;
			if (isEmptyFormat) {
				const start = from - mark.length;
				return {
					changes: { from: start, to: to + mark.length },
					range: EditorSelection.cursor(start),
				};
			}
			const changes = existing
				? existing
						.getChildren("EmphasisMark")
						.map((child) => ({ from: child.from, to: child.to }))
				: [
						{ from, insert: mark },
						{ from: to, insert: mark },
					];
			const set = state.changes(changes);
			// The selection stays inside the marks that this adds.
			const inside = (position: number) => {
				if (from === to && !existing) return from + mark.length;
				const clamped = Math.min(Math.max(position, from), to);
				return set.mapPos(clamped, clamped === from ? 1 : -1);
			};
			return {
				changes: set,
				range: EditorSelection.range(inside(range.anchor), inside(range.head)),
			};
		});
		dispatch(
			state.update(change, { userEvent: "input", scrollIntoView: true }),
		);
		return true;
	};
}

// Enter continues a list, and Backspace removes its marker.
export const reviewLanguage = markdown({
	extensions: REVIEW_SYNTAX,
	completeHTMLTags: false,
});

export const reviewPreview = [reviewLanguage, livePreview];
