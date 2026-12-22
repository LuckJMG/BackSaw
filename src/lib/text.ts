import { firstText } from "./markdown.ts";

const sentences = new Intl.Segmenter(undefined, { granularity: "sentence" });

export function firstSentence(text: string): string {
	const line = firstText(text).trim().split("\n", 1)[0];
	const [first] = sentences.segment(line);
	return first?.segment.trim() ?? "";
}
