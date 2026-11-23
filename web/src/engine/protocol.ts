import type { Answer, Position } from "./consult";
import type { BotName, Reasoning, View } from "./types";

/** What the page asks the worker. Every request gets exactly one final answer. */
export type Request =
	/** A new game from `seed`, with a bot in each seat that has one: null is a person. */
	| {
			type: "new";
			seed: number;
			bots: [BotName | null, BotName | null];
			botSeeds: [number, number];
	  }
	| { type: "play"; card: number }
	/** The bot of the seat to move chooses and plays its card. */
	| { type: "think" }
	/** One hand put to several bots: the opening lead of `seed`'s deal, then each bot's answer to it. No game is
	 * touched. */
	| { type: "consult"; seed: number };

/** What the worker answers: `thinking` comes zero or more times before a `move`, and a `position` and the `answer`s
 * before `consulted`. */
export type Response =
	/** What each seat sees: seat 0, then seat 1. */
	| { type: "view"; views: [View, View] }
	| { type: "thinking"; reasoning: Reasoning; elapsedMs: number }
	| {
			type: "move";
			/** The seat that played. */
			seat: number;
			card: number;
			reasoning: Reasoning;
			elapsedMs: number;
			stoppedEarly: boolean;
			views: [View, View];
	  }
	| { type: "position"; position: Position }
	| { type: "answer"; seed: number; answer: Answer }
	| { type: "consulted"; seed: number }
	| { type: "error"; message: string };

/** The longest a bot may think about one card before it plays its best so far (SPEC.md, decision 12). */
export const THINK_CAP_MS = 1000;
