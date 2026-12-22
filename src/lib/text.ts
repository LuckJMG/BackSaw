import { firstText } from "./markdown.ts";

const sentences = new Intl.Segmenter(undefined, { granularity: "sentence" });

export function firstSentence(text: string): string {
	const line = firstText(text).trim().split("\n", 1)[0];
	const [first] = sentences.segment(line);
	return first?.segment.trim() ?? "";
}

// The review to store. Null means that the user wrote nothing, so that the entry
// follows the template. An empty text means that the user removed the template.
export function reviewToStore(
	text: string,
	template: string | null,
): string | null {
	if (!text.trim()) return template ? "" : null;
	return text === template ? null : text;
}
