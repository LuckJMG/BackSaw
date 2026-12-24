import type { DbEntry } from "./db";
import { asEnded } from "./runs";
import { sortEntries } from "./sort";

// One for each entry of History, with the last end date first. The ones without an end date go last, and the last
// added one goes first.
export function endedEntries(entries: DbEntry[]): DbEntry[] {
	return sortEntries(entries.flatMap((e) => asEnded(e) ?? []).toReversed(), {
		key: "ended",
		desc: true,
	});
}

const byRank = (a: DbEntry, b: DbEntry) => (a.rank ?? 0) - (b.rank ?? 0);

// The ids of every entry with a place, best first. An entry that is not ended keeps its
// place, but the view does not show it.
export function rankedIds(entries: DbEntry[]): number[] {
	return entries
		.filter((e) => e.rank !== null)
		.toSorted(byRank)
		.map((e) => e.id);
}

// An entry that ended long ago can be new in the backlog.
const lastDate = ({ ended, added }: DbEntry) =>
	[ended ?? "", added ?? ""].toSorted()[1];

export function splitByRank(entries: DbEntry[]) {
	const ended = endedEntries(entries);
	return {
		placed: ended.filter((e) => e.rank !== null).toSorted(byRank),
		unplaced: ended
			.filter((e) => e.rank === null)
			.toSorted(
				(a, b) => lastDate(b).localeCompare(lastDate(a)) || b.id - a.id,
			),
	};
}

// Puts the entry at a position among the ones that the view shows.
export function moveInRanking(
	ranking: number[],
	shown: ReadonlySet<number>,
	id: number,
	position: number,
): number[] {
	const others = ranking.filter((other) => other !== id);
	const next = others.filter((other) => shown.has(other))[position];
	const index = next === undefined ? others.length : others.indexOf(next);
	return others.toSpliced(index, 0, id);
}

// One moment of the questions that place the entries of a queue, one after the other.
export type Step = {
	// The ids in the ranking before the current entry has its new place.
	ranking: number[];
	// How many entries of the queue have their place. The next one is the current one.
	done: number;
	// The positions that are still possible for the current entry.
	first: number;
	last: number;
};

const middleOf = ({ first, last }: Step) => Math.floor((first + last) / 2);

export class Placement {
	#queue: number[];
	#shown: ReadonlySet<number>;

	constructor(queue: number[], shown: ReadonlySet<number>) {
		this.#queue = queue;
		this.#shown = shown;
	}

	start(ranking: number[], done = 0): Step {
		const step = { ranking, done, first: 0, last: 0 };
		if (this.isFinished(step)) return step;
		return this.#settle({ ...step, last: this.#others(step).length });
	}

	isFinished(step: Step): boolean {
		return step.done === this.#queue.length;
	}

	// The two ids of the question: the current entry, and the one in the middle of its positions.
	question(step: Step): [number, number] {
		return [this.#queue[step.done], this.#others(step)[middleOf(step)]];
	}

	answer(step: Step, isBetter: boolean): Step {
		const middle = middleOf(step);
		return this.#settle(
			isBetter ? { ...step, last: middle } : { ...step, first: middle + 1 },
		);
	}

	#others({ ranking, done }: Step): number[] {
		return ranking.filter(
			(id) => id !== this.#queue[done] && this.#shown.has(id),
		);
	}

	// With only one position left, the entry has its place and the next one starts.
	#settle(step: Step): Step {
		if (step.first < step.last) return step;
		const id = this.#queue[step.done];
		return this.start(
			moveInRanking(step.ranking, this.#shown, id, step.first),
			step.done + 1,
		);
	}
}

export const questionsLeft = ({ first, last }: Step) =>
	Math.ceil(Math.log2(last - first + 1));
