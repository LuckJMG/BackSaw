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
