<script lang="ts">
import { history, historyKeymap, standardKeymap } from "@codemirror/commands";
import { Annotation } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { onMount } from "svelte";
import type { ClassValue } from "svelte/elements";
import { reviewPreview, toggleFormat } from "#lib/markdown.ts";

type Props = {
	label?: string;
	value: string;
	onInput: (text: string) => void;
	onBlur?: () => void;
	class?: ClassValue;
};

let {
	label = "Review",
	value,
	onInput,
	onBlur,
	class: className,
}: Props = $props();

const id = $props.id();
const fromOutside = Annotation.define<boolean>();
let parent: HTMLElement;
let view: EditorView | undefined;
const theme = EditorView.theme({
	"&": { flex: "1", minWidth: "0" },
	"&.cm-focused": { outline: "none" },
	".cm-scroller": {
		flexGrow: "1",
		alignItems: "stretch",
		fontFamily: "inherit",
		lineHeight: "inherit",
	},
	".cm-content": {
		// A line has 36 em at most, and a click next to it still reaches the text.
		padding: "0 max(0px, 100% - 36em) 0 0",
		caretColor: "var(--text)",
		outline: "none",
	},
	".cm-line": { padding: "0" },
});

onMount(() => {
	view = new EditorView({
		parent,
		doc: value,
		extensions: [
			history(),
			keymap.of([
				{ key: "Mod-b", run: toggleFormat("StrongEmphasis", "**") },
				{ key: "Mod-i", run: toggleFormat("Emphasis", "*") },
				...historyKeymap,
				...standardKeymap,
			]),
			reviewPreview,
			EditorView.lineWrapping,
			EditorView.contentAttributes.of({
				"aria-labelledby": id,
				spellcheck: "true",
			}),
			EditorView.updateListener.of((update) => {
				const isOutside = update.transactions.some((t) =>
					t.annotation(fromOutside),
				);
				if (!update.docChanged) return;
				if (!isOutside) onInput(update.state.doc.toString());
			}),
			EditorView.domEventHandlers({
				blur: () => onBlur?.(),
			}),
			theme,
		],
	});
	return () => view?.destroy();
});

// The Undo button and a new form change the text from outside. The derived value
// runs the effect only for a new text, so that a save of another field does not
// take away what the user types.
const incoming = $derived(value);
$effect(() => {
	const text = incoming;
	const current = view?.state.doc.toString() ?? "";
	if (!view || text === current || (!text.trim() && !current.trim())) return;
	view.dispatch({
		changes: { from: 0, to: view.state.doc.length, insert: text },
		annotations: fromOutside.of(true),
	});
});
</script>

<div class="flex flex-col gap-2">
	<span {id} class="font-medium">{label}</span>
	<div
		bind:this={parent}
		class={[
			"field flex h-auto cursor-text py-2 outline-offset-2 outline-text has-focus-visible:outline-2",
			className,
		]}
	></div>
</div>
