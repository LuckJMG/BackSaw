// The text of `db.rs`. It also replaces the text of the system that `required` shows.
// It runs again when the app changes the value, because an old error must not stay.
export const checkTitle = (value: () => string) => check(value, "title");
export const checkName = (value: () => string) => check(value, "name");

function check(value: () => string, what: string) {
	return (input: HTMLInputElement) => {
		value();
		const update = () =>
			input.setCustomValidity(input.value.trim() ? "" : `Write a ${what}.`);
		update();
		input.addEventListener("input", update);
		return () => input.removeEventListener("input", update);
	};
}
