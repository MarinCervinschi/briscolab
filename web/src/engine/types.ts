// What the engine sends as JSON (engine/wasm/src/lib.rs). The engine owns the rules: points, legality and the
// winner of a trick all come from it, never from here.

export type Suit = "coppe" | "denari" | "bastoni" | "spade";

export interface Card {
	/** 0 to 39, the engine's index. */
	index: number;
	/** The engine's short name, such as `1c` or `10s`. */
	name: string;
	suit: Suit;
	/** 1 to 10: Fante is 8, Cavallo 9, Re 10. */
	rank: number;
	points: number;
}

export interface Trick {
	leader: number;
	cards: [Card, Card];
	winner: number;
	points: number;
}

/** What one seat knows of the game. */
export interface View {
	seat: number;
	hand: Card[];
	table: Card[];
	briscola: Card;
	briscolaDrawnBy: number | null;
	deckLen: number;
	handLens: [number, number];
	leader: number;
	toPlay: number | null;
	tricks: Trick[];
	points: [number, number];
	outcome: { winner: number | null } | null;
}

export type GreedyRule = "lead" | "take" | "giveAway";
export type HardRule =
	| "lead"
	| "assoOnTreOfBriscola"
	| "spareOnBriscola"
	| "assoOnCarico"
	| "briscolaOnCarico"
	| "strongestOfSuit"
	| "spare";

export type Reasoning =
	| { kind: "random" }
	| { kind: "rule"; bot: "greedy"; rule: GreedyRule }
	| { kind: "rule"; bot: "hard"; rule: HardRule }
	| { kind: "exact"; results: { card: Card; points: number }[] }
	| {
			kind: "search";
			iterations: number;
			budget: number;
			cards: { card: Card; visits: number; expectedPoints: number }[];
			hypotheses: { iteration: number; hand: Card[]; points: number }[];
	  }
	| {
			kind: "sampling";
			/** The deals tried so far. */
			deals: number;
			budget: number;
			cards: { card: Card; expectedPoints: number }[];
			/** The latest deals, newest first: the hand imagined for the opponent, and each card's points in the order of
			 * `cards`. */
			samples: { deal: number; hand: Card[]; points: number[] }[];
	  }
	| {
			kind: "network";
			cards: { card: Card; probability: number }[];
			/** What goes in, 0 to 1: the hand, the table, the cards played, the known card, the briscola, its points,
			 * the opponent's points, the deck and whether it leads. */
			inputs: number[];
			/** The most active neurons of each hidden layer, in index order, 0 to 1 against the largest. */
			hidden: number[][];
			/** How many neurons a hidden layer has. */
			width: number;
	  };

/** The bots the engine knows by name; `pimc:<n>` sets the deals and `ismcts:<n>` the iterations. */
export type BotName =
	| "random"
	| "greedy"
	| "hard"
	| "endgame"
	| "pimc"
	| `pimc:${number}`
	| "ismcts"
	| `ismcts:${number}`
	| "ppo";

/** A whole search, kept for replaying it: every deal PIMC tried, or ISMCTS's tree and every iteration. Cards are
 * indices into `deck`. */
export type Trace =
	| {
			kind: "sampling";
			deck: Card[];
			cards: number[];
			/** Each card's points on the deal, in the order of `cards`. */
			deals: { hand: number[]; points: number[] }[];
	  }
	| {
			kind: "search";
			deck: Card[];
			/** In creation order; the first is the root, with nothing in it. */
			nodes: { card: number | null; mover: number | null; parent: number | null }[];
			/** `path` runs from one of the bot's cards down the tree, as indices into `nodes`. */
			iterations: { hand: number[]; path: number[]; points: number }[];
	  };
