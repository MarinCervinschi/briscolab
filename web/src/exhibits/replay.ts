import type { Card, Reasoning } from "@/engine/types";

import type { SamplingTrace, SearchTrace } from "./index";

// A recorded search played back to any moment. Only counting happens here: which cards were tried, how often and
// with how many points is all the engine's.

export interface CardTally {
	card: Card;
	/** Iterations that went through the card, or deals it was tried on. */
	visits: number;
	/** The bot's mean points over those; 0 before the first. */
	expectedPoints: number;
}

/** ISMCTS after its first `iterations` iterations: each of the bot's cards, in index order. */
export function searchTally(trace: SearchTrace, iterations: number): CardTally[] {
	const tallies = new Map<number, { visits: number; points: number }>();
	trace.nodes.forEach((node, i) => {
		if (node.parent === 0) tallies.set(i, { visits: 0, points: 0 });
	});
	for (const { path, points } of trace.iterations.slice(0, iterations)) {
		const tally = tallies.get(path[0])!;
		tally.visits += 1;
		tally.points += points;
	}
	return [...tallies]
		.map(([node, { visits, points }]) => ({
			card: trace.deck[trace.nodes[node].card!],
			visits,
			expectedPoints: visits ? points / visits : 0,
		}))
		.sort((a, b) => a.card.index - b.card.index);
}

/** PIMC after its first `deals` deals: each of the bot's cards, in index order. */
export function samplingTally(trace: SamplingTrace, deals: number): CardTally[] {
	const done = trace.deals.slice(0, deals);
	return trace.cards.map((card, i) => ({
		card: trace.deck[card],
		visits: done.length,
		expectedPoints: done.length
			? done.reduce((sum, deal) => sum + deal.points[i], 0) / done.length
			: 0,
	}));
}

/** The card a tally leads to, as the engine picks: ISMCTS by visits, PIMC by points, the lowest index on a tie. */
export function leader(
	tallies: CardTally[],
	by: "visits" | "expectedPoints"
): CardTally {
	return tallies.reduce((best, t) => (t[by] > best[by] ? t : best));
}

export interface TreeNode {
	/** Index into the trace's nodes. */
	id: number;
	card: Card;
	parent: number;
	depth: number;
	/** The iteration that added it, counting from 1. */
	born: number;
	/** Iterations through it, over the whole search. */
	visits: number;
}

/** The search tree without its root, in creation order, each node with the iteration that added it. */
export function searchTree(trace: SearchTrace): TreeNode[] {
	const depth = new Map<number, number>([[0, 0]]);
	const born = new Map<number, number>();
	const visits = new Map<number, number>();
	trace.iterations.forEach(({ path }, i) => {
		for (const node of path) {
			if (!born.has(node)) born.set(node, i + 1);
			visits.set(node, (visits.get(node) ?? 0) + 1);
		}
	});
	return trace.nodes.flatMap((node, id) => {
		if (node.parent === null || node.card === null) return [];
		const d = depth.get(node.parent)! + 1;
		depth.set(id, d);
		return [
			{
				id,
				card: trace.deck[node.card],
				parent: node.parent,
				depth: d,
				born: born.get(id) ?? trace.iterations.length,
				visits: visits.get(id) ?? 0,
			},
		];
	});
}

type SearchReasoning = Extract<Reasoning, { kind: "search" }>;
type SamplingReasoning = Extract<Reasoning, { kind: "sampling" }>;

// How many of its latest deals the engine's reasoning carries.
const LATEST = 8;

/** What the engine's reasoning read after the first `iterations` iterations of a recorded ISMCTS search. */
export function searchReasoningAt(
	trace: SearchTrace,
	iterations: number
): SearchReasoning {
	const first = Math.max(0, iterations - LATEST);
	return {
		kind: "search",
		iterations,
		budget: trace.iterations.length,
		cards: searchTally(trace, iterations).filter(tally => tally.visits > 0),
		hypotheses: trace.iterations
			.slice(first, iterations)
			.map(({ hand, points }, i) => ({
				iteration: first + i + 1,
				hand: hand.map(card => trace.deck[card]),
				points,
			}))
			.reverse(),
	};
}

/** What the engine's reasoning read after the first `deals` deals of a recorded PIMC search. */
export function samplingReasoningAt(
	trace: SamplingTrace,
	deals: number
): SamplingReasoning {
	const first = Math.max(0, deals - LATEST);
	return {
		kind: "sampling",
		deals,
		budget: trace.deals.length,
		cards: samplingTally(trace, deals),
		samples: trace.deals
			.slice(first, deals)
			.map(({ hand, points }, i) => ({
				deal: first + i + 1,
				hand: hand.map(card => trace.deck[card]),
				points,
			}))
			.reverse(),
	};
}
