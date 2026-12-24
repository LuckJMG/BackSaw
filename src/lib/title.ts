// The text of `db.rs`. It also replaces the text of the system that `required` shows.
// It runs again when the app changes the value, because an old error must not stay.
export function checkTitle(value: () => string) {
	return (input: HTMLInputElement) => {
		value();
		const check = () =>
			input.setCustomValidity(input.value.trim() ? "" : "Write a title.");
		check();
		input.addEventListener("input", check);
		return () => input.removeEventListener("input", check);
	};
}
