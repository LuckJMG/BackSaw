// The rule of `db.rs`: more than 0. The attribute `min` cannot exclude its own value.
// It runs again when the app changes the value, because an old error must not stay.
export function checkScore(value: () => number | null) {
	return (input: HTMLInputElement) => {
		value();
		const check = () =>
			input.setCustomValidity(
				input.valueAsNumber <= 0 ? "The score must be more than 0." : "",
			);
		check();
		input.addEventListener("input", check);
		return () => input.removeEventListener("input", check);
	};
}

// A small score that would show as zero keeps all its decimals.
export function formatScore(score: number, digits: number): string {
	const text = score.toFixed(digits);
	return Number(text) > 0 ? text : String(score);
}
