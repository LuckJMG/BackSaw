// Page numbers to show: first, last and the neighbors of `page`. `null` is an ellipsis.
export function pageItems(page: number, totalPages: number): (number | null)[] {
	let start = 2;
	let end = totalPages - 1;
	if (totalPages >= 7) {
		if (page < 4) end = 4;
		else if (page > totalPages - 3) start = totalPages - 3;
		else {
			start = page - 1;
			end = page + 1;
		}
	}
	const pages = new Set([1, totalPages]);
	for (let p = start; p <= end; p++) pages.add(p);

	const items: (number | null)[] = [];
	let last = 0;
	for (const p of [...pages].sort((a, b) => a - b)) {
		if (p - last > 1) items.push(null);
		items.push(p);
		last = p;
	}
	return items;
}
