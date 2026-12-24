// The rule of `db.rs`: more than 0. The attribute `min` cannot exclude its own value.
// It runs again when the app changes the value, because an old error must not stay.
export function checkPositive(
	name: "score" | "duration",
	value: () => number | null,
) {
	return (input: HTMLInputElement) => {
		value();
		const check = () =>
			input.setCustomValidity(
				input.valueAsNumber <= 0 ? `The ${name} must be more than 0.` : "",
			);
		check();
		input.addEventListener("input", check);
		return () => input.removeEventListener("input", check);
	};
}

// The same decimals for a whole list, so that the points align.
export function scoreDigits(scores: (number | null)[]): number {
	const decimals = scores.map(
		(s) => String(s ?? "").split(".")[1]?.length ?? 0,
	);
	return Math.min(2, Math.max(0, ...decimals));
}

// A small score that would show as zero keeps all its decimals.
export function formatScore(score: number | null, digits: number): string {
	if (score === null) return "";
	const text = score.toFixed(digits);
	return Number(text) > 0 ? text : String(score);
}

export function formatDuration(value: number | null, unit: string | null) {
	return value === null ? "" : `${value} ${unit ?? ""}`.trim();
}

// The width in rem that the longest duration needs. A character needs about 0.5 rem.
export const durationWidth = (
	entries: { duration: number | null }[],
	unit: string | null,
) =>
	Math.max(0, ...entries.map((e) => formatDuration(e.duration, unit).length)) /
	2;
