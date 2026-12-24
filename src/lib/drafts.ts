// A waiting draft is the new entry that the user began before "Add next".
type Kind = "entry" | "waiting" | "backlog";

// An entry draft has the id of its backlog. The draft of a new backlog has no id.
const keyOf = (kind: Kind, backlogId: number | undefined) =>
	`${kind}Draft ${backlogId ?? "new"}`;

// A draft outlives the app, because a review or its template takes time to write.
export function loadDraft<T>(
	kind: Kind,
	backlogId: number | undefined,
): Partial<T> | null {
	const stored = localStorage.getItem(keyOf(kind, backlogId));
	return stored && JSON.parse(stored);
}

export function saveDraft(
	kind: Kind,
	backlogId: number | undefined,
	draft: object | null,
) {
	const key = keyOf(kind, backlogId);
	if (draft) localStorage.setItem(key, JSON.stringify(draft));
	else localStorage.removeItem(key);
}

// An import gives new ids to the backlogs, so nothing can reach the old drafts.
export function clearDrafts() {
	for (const key of Object.keys(localStorage))
		if (/^(entry|waiting|backlog)Draft \d+$/.test(key))
			localStorage.removeItem(key);
}
