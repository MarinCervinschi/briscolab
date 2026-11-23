import { describe, expect, it } from "vitest";

import { answerOf, featured, loadIsmctsTrace, loadPimcTrace } from "./index";
import {
	leader,
	samplingReasoningAt,
	samplingTally,
	searchReasoningAt,
	searchTally,
	searchTree,
} from "./replay";

// The recorded searches of the featured hand (scripts/exhibits.mjs), against what the engine reported for them.

describe("a recorded ISMCTS search played back", () => {
	it("reads at its end exactly what the engine's reasoning read", async () => {
		const trace = await loadIsmctsTrace();
		const engine = answerOf(featured, "ismcts", "search")!.reasoning;
		const replayed = searchReasoningAt(trace, trace.iterations.length);
		expect({ ...replayed, cards: [] }).toEqual({ ...engine, cards: [] });
		expect(replayed.cards.map(c => [c.card, c.visits])).toEqual(
			engine.cards.map(c => [c.card, c.visits])
		);
		// The engine sums each iteration's share of the 120 points, the replay its points: the last digits differ.
		replayed.cards.forEach((card, i) =>
			expect(card.expectedPoints).toBeCloseTo(engine.cards[i].expectedPoints, 9)
		);
	});

	it("leads to the card the engine played", async () => {
		const trace = await loadIsmctsTrace();
		const tally = searchTally(trace, trace.iterations.length);
		expect(leader(tally, "visits").card.index).toBe(
			answerOf(featured, "ismcts", "search")!.card
		);
	});

	it("counts one visit per iteration, split among the bot's cards", async () => {
		const trace = await loadIsmctsTrace();
		for (const iterations of [1, 10, 500]) {
			const visits = searchTally(trace, iterations).map(t => t.visits);
			expect(visits.reduce((a, b) => a + b, 0)).toBe(iterations);
		}
	});

	it("draws every node but the root, each born no later than those after it", async () => {
		const trace = await loadIsmctsTrace();
		const tree = searchTree(trace);
		expect(tree).toHaveLength(trace.nodes.length - 1);
		for (const [i, node] of tree.entries()) {
			expect(node.parent).toBeLessThan(node.id);
			expect(node.visits).toBeGreaterThan(0);
			if (i > 0) expect(node.born).toBeGreaterThanOrEqual(tree[i - 1].born);
		}
	});
});

describe("a recorded PIMC search played back", () => {
	it("reads at its end exactly what the engine's reasoning read", async () => {
		const trace = await loadPimcTrace();
		const engine = answerOf(featured, "pimc", "sampling")!.reasoning;
		const replayed = samplingReasoningAt(trace, trace.deals.length);
		expect(replayed.samples).toEqual(engine.samples);
		expect(replayed.cards.map(c => c.card)).toEqual(engine.cards.map(c => c.card));
		replayed.cards.forEach((card, i) =>
			expect(card.expectedPoints).toBeCloseTo(engine.cards[i].expectedPoints, 9)
		);
	});

	it("leads to the card the engine played", async () => {
		const trace = await loadPimcTrace();
		const tally = samplingTally(trace, trace.deals.length);
		expect(leader(tally, "expectedPoints").card.index).toBe(
			answerOf(featured, "pimc", "sampling")!.card
		);
	});
});
