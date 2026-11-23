import type { Answer, Position } from "@/engine/consult";
import type { Reasoning, Trace, View } from "@/engine/types";

import featuredData from "./data/featured.json";

// What the engine answered on the site's fixed deals, recorded by scripts/exhibits.mjs. The featured hand comes
// with the page; the larger records load when a figure first needs them.

/** One hand and each consulted bot's answer to it. */
export interface Consultation extends Position {
	answers: Answer[];
}

export interface Featured extends Consultation {
	/** A later moment of the same deal, between Hard and the champion: the deck is empty and every card's result is
	 * exact. Null if the deal never gave seat 1 that choice. */
	endgame: { view: View; reasoning: Extract<Reasoning, { kind: "exact" }> } | null;
}

export type SamplingTrace = Extract<Trace, { kind: "sampling" }>;
export type SearchTrace = Extract<Trace, { kind: "search" }>;

export const featured = featuredData as unknown as Featured;

export const loadExamples = () =>
	import("./data/examples.json").then(m => m.default as unknown as Consultation[]);
export const loadPimcTrace = () =>
	import("./data/pimc.json").then(m => m.default as unknown as SamplingTrace);
export const loadIsmctsTrace = () =>
	import("./data/ismcts.json").then(m => m.default as unknown as SearchTrace);

/** The answer of one bot in a consultation. */
export function answerOf<K extends Reasoning["kind"]>(
	consultation: Consultation,
	bot: Answer["bot"],
	kind: K
): (Answer & { reasoning: Extract<Reasoning, { kind: K }> }) | undefined {
	const answer = consultation.answers.find(a => a.bot === bot);
	return answer?.reasoning.kind === kind
		? (answer as Answer & { reasoning: Extract<Reasoning, { kind: K }> })
		: undefined;
}
