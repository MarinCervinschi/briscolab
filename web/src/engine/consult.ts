// One hand put to several bots: each answers the same opening lead of the same deal. The site's worker runs this
// for a seed the visitor types, and scripts/exhibits.mjs for the hands the pages show before the engine loads, so
// both read the engine the same way. Node runs this file as it is: relative imports carry their extension.
import type { BotName, Card, Reasoning, Trace, Trick, View } from "./types.ts";

/** The engine's `Session`, as wasm-bindgen exports it. */
export interface EngineSession {
	seatBot(seat: number, bot: string, seed: number): void;
	view(seat: number): string;
	play(card: number): void;
	think(): void;
	thinkTraced(): void;
	step(iterations: number): boolean;
	done(): boolean;
	reasoning(): string;
	trace(): string;
	playThought(): number;
	free(): void;
}
export type SessionClass = new (seed: number) => EngineSession;

/** The bots that answer, weakest first. Endgame is left out: while the deck lasts it plays Hard's card. */
export const CONSULTED = [
	"greedy",
	"hard",
	"pimc",
	"ismcts",
	"ppo",
] as const satisfies readonly BotName[];
export type Consulted = (typeof CONSULTED)[number];

/** Who leads the hand: seat 0, as Hard. */
export const LEADER = "hard" satisfies BotName;
/** The seat that answers. */
export const ANSWERER = 1;

/** Each seat's bot seed, from the deal's, as a watched game derives them: `/watch?bots=hard,<bot>&seed=<seed>`
 * opens with the same two cards. */
export function botSeeds(seed: number): [number, number] {
	return [seed ^ 0x5eed, seed ^ 0xb075];
}

export interface Answer {
	bot: Consulted;
	/** The card's index. */
	card: number;
	reasoning: Reasoning;
	/** The trick the card closes: who takes it, and its points. */
	trick: Trick;
}

/** The hand as the answering seat sees it, with the card it has to answer. */
export interface Position {
	seed: number;
	lead: Card;
	view: View;
}

/** A session at the moment seat 1 has to answer the opening lead of `seed`'s deal. */
function opened(Session: SessionClass, seed: number): EngineSession {
	const session = new Session(seed);
	session.seatBot(0, LEADER, botSeeds(seed)[0]);
	session.think();
	session.playThought();
	return session;
}

export function position(Session: SessionClass, seed: number): Position {
	const session = opened(Session, seed);
	const view = JSON.parse(session.view(ANSWERER)) as View;
	session.free();
	return { seed, lead: view.table[0], view };
}

/**
 * `bot`'s card for the hand of `seed`, and why. A search stops at `capMs` and answers with its best so far;
 * `trace` also returns the whole search, for the bots that keep one.
 */
export function answer(
	Session: SessionClass,
	seed: number,
	bot: Consulted,
	{ capMs = Infinity, trace = false }: { capMs?: number; trace?: boolean } = {}
): Answer & { trace?: Trace } {
	const session = opened(Session, seed);
	session.seatBot(ANSWERER, bot, botSeeds(seed)[ANSWERER]);
	const start = performance.now();
	if (trace) session.thinkTraced();
	else session.think();
	while (!session.done() && performance.now() - start < capMs) session.step(25);
	const reasoning = JSON.parse(session.reasoning()) as Reasoning;
	const kept =
		trace && (reasoning.kind === "search" || reasoning.kind === "sampling")
			? (JSON.parse(session.trace()) as Trace)
			: undefined;
	const card = session.playThought();
	const trick = (JSON.parse(session.view(ANSWERER)) as View).tricks.at(-1)!;
	session.free();
	return { bot, card, reasoning, trick, ...(kept && { trace: kept }) };
}

/** The first card seat 1 plays with the deck empty in the game Hard and `bot` play from `seed`, and the exact
 * result of each of its cards. Null if seat 1 never has that choice. */
export function endgame(
	Session: SessionClass,
	seed: number,
	bot: Consulted
): { view: View; reasoning: Extract<Reasoning, { kind: "exact" }> } | null {
	const session = new Session(seed);
	const seeds = botSeeds(seed);
	session.seatBot(0, LEADER, seeds[0]);
	session.seatBot(ANSWERER, bot, seeds[ANSWERER]);
	try {
		for (;;) {
			const view = JSON.parse(session.view(ANSWERER)) as View;
			if (view.toPlay === null) return null;
			session.think();
			while (!session.done()) session.step(100);
			const reasoning = JSON.parse(session.reasoning()) as Reasoning;
			if (view.toPlay === ANSWERER && reasoning.kind === "exact")
				return { view, reasoning };
			session.playThought();
		}
	} finally {
		session.free();
	}
}
