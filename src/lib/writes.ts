import { errorText } from "./errors.ts";

// Keeps the changes that are not saved yet, so that a failed write does not lose them.
export function writeQueue<T extends { id: number }>(
	send: (items: T[]) => Promise<void>,
) {
	// The latest version of each item.
	const unsaved = new Map<number, T>();
	let last: Promise<string | null> = Promise.resolve(null);

	async function attempt(items: T[]): Promise<string | null> {
		try {
			await send(items);
		} catch (e) {
			return errorText(e);
		}
		for (const item of items) {
			// A newer version can arrive during the write.
			if (unsaved.get(item.id) === item) unsaved.delete(item.id);
		}
		return null;
	}

	async function sendAll(): Promise<string | null> {
		const items = [...unsaved.values()];
		if (items.length === 0) return null;
		const failure = await attempt(items);
		if (failure === null || items.length === 1) return failure;
		// One invalid item must not block the others.
		let reason: string | null = null;
		for (const item of items) reason = (await attempt([item])) ?? reason;
		return reason;
	}

	return {
		add(items: T[]) {
			for (const item of items) unsaved.set(item.id, item);
		},
		// The version that is not saved yet, if there is one.
		unsavedOf(id: number): T | undefined {
			return unsaved.get(id);
		},
		forget(ids: number[]) {
			for (const id of ids) unsaved.delete(id);
		},
		forgetAll() {
			unsaved.clear();
		},
		// Gives the reason if something was not saved. It never throws.
		flush(): Promise<string | null> {
			// One write at a time, so that an old version never lands on a new one.
			last = last.then(sendAll);
			return last;
		},
	};
}
