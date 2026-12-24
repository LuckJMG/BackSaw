const PREFIX = "entryDraft ";

// The draft of a new entry in a backlog. It outlives the app, because a review takes time to write.
export function loadDraft<T>(backlogId: number): Partial<T> | null {
	const stored = localStorage.getItem(PREFIX + backlogId);
	return stored && JSON.parse(stored);
}

export function saveDraft(backlogId: number, draft: object | null) {
	if (draft) localStorage.setItem(PREFIX + backlogId, JSON.stringify(draft));
	else localStorage.removeItem(PREFIX + backlogId);
}

// An import gives new ids to the backlogs, so nothing can reach the old drafts.
export function clearDrafts() {
	for (const key of Object.keys(localStorage))
		if (key.startsWith(PREFIX)) localStorage.removeItem(key);
}
