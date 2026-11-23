import { type ReactNode, useEffect, useRef } from "react";

import { motion } from "motion/react";

import { Chip } from "@/components/chip";
import type { Card, Trick, View } from "@/engine/types";
import { cardName } from "@/lib/cards";
import { cn } from "@/lib/cn";
import { progress } from "@/lib/game/reasoning";
import { BOT, type GameState, TRICK_MS } from "@/lib/game/runner";
import { playSound } from "@/lib/sound";
import { m } from "@/paraglide/messages";

import { CardBack, CardFace } from "./card";
import { MovingCard, TRAVEL_S, sendToPile, usePlaces } from "./moving-card";

/** How the game opens: the bot shuffles, then deals three cards each and turns the briscola. */
export type Stage = "shuffle" | "deal" | "play";

// The player is dealt first, one card at a time, as the dealer does at the table.
const DEAL_GAP_S = 0.15;
export const BRISCOLA_DELAY_S = 6 * DEAL_GAP_S + 0.1;
export const DEAL_S = BRISCOLA_DELAY_S + TRAVEL_S;
export const SHUFFLE_S = 1.3;

function dealDelay(seat: number, i: number) {
	return (2 * i + (seat === BOT ? 1 : 0)) * DEAL_GAP_S;
}

/** After a trick the winner draws first. */
function drawDelay(view: View, seat: number) {
	return view.leader === seat ? 0 : 0.2;
}

/** The table the game is played on (the `felt` of globals.css): a lit plate with a faint drawing grid, as on the card backs. */
export function Felt({
	children,
	className,
}: {
	children: ReactNode;
	className?: string;
}) {
	return (
		<div className={cn("felt rounded-[32px] lg:rounded-[40px]", className)}>
			<div
				aria-hidden="true"
				className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-[linear-gradient(to_right,color-mix(in_oklab,var(--color-data)_9%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklab,var(--color-data)_9%,transparent)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)] bg-[size:32px_32px]"
			/>
			<div
				aria-hidden="true"
				className="border-data/15 pointer-events-none absolute inset-3 -z-10 rounded-[24px] border lg:inset-4 lg:rounded-[30px]"
			/>
			{children}
		</div>
	);
}

/** The top seat's hand: backs, or its `cards` face up when they are shown. */
export function BotHand({
	view,
	label,
	stage,
	cards,
}: {
	view: View;
	label: string;
	stage: Stage;
	cards?: Card[];
}) {
	const places = usePlaces();
	const row = useRef<HTMLDivElement>(null);
	// Each back sits in a slot that never moves, so a back still arriving from the deck is measured in its place.
	useEffect(() => {
		places.botHand = [...(row.current?.children ?? [])].map(el =>
			el.getBoundingClientRect()
		);
	});
	return (
		<div
			ref={row}
			className="flex min-h-(--back-h) gap-2 max-[359px]:gap-1 lg:justify-center lg:gap-3"
		>
			{stage !== "shuffle" &&
				Array.from({ length: view.handLens[BOT] }, (_, i) => (
					<span key={i} className="block">
						<MovingCard
							card={cards?.[i]}
							label={label}
							sound="deal"
							from={() => places.deck}
							delay={stage === "deal" ? dealDelay(BOT, i) : drawDelay(view, BOT)}
							className="h-(--back-h) w-[calc(var(--back-h)*0.61)]"
						/>
					</span>
				))}
		</div>
	);
}

export function Status({
	state,
	stage,
	avatar,
	onSkip,
}: {
	state: GameState;
	stage: Stage;
	/** The bot's robot, beside what the bot is doing. */
	avatar: ReactNode;
	onSkip: () => void;
}) {
	const { phase, reasoning, lastTrick } = state;
	let text = "";
	if (phase === "player") text = m.game_your_turn();
	// A finished search is the one behind the last card, still on screen until the new one reports.
	const searched = progress(reasoning);
	if (phase === "bot")
		text =
			searched && searched.done < searched.total
				? m.game_bot_thinking_iterations(searched)
				: m.game_bot_thinking();
	if (lastTrick)
		text =
			lastTrick.winner === BOT
				? m.game_bot_takes({ points: lastTrick.points })
				: m.game_you_take({ points: lastTrick.points });
	if (stage === "shuffle") text = m.game_shuffling();
	if (stage === "deal") text = m.game_dealing();
	// Read out once per turn and trick, without the search's running count.
	const spoken =
		phase === "bot" && !lastTrick && stage === "play" ? m.game_bot_thinking() : text;
	// The bot's robot stands by what the bot does; an orange dot by what is the player's.
	const botActs =
		stage === "play" && (lastTrick ? lastTrick.winner === BOT : phase === "bot");
	const yours = stage === "play" && !botActs;
	return (
		<div className="mt-3 flex h-11 items-center gap-2 lg:justify-center">
			<span className="sr-only" aria-live="polite">
				{spoken}
			</span>
			{text && (
				<span aria-hidden="true" className="flex min-w-0">
					<Chip
						tone={yours ? "signal" : undefined}
						avatar={botActs ? avatar : undefined}
						className="min-w-0"
					>
						<span className="truncate">{text}</span>
					</Chip>
				</span>
			)}
			{phase === "bot" && (
				<button
					type="button"
					onClick={onSkip}
					className="glass relative h-11 shrink-0 rounded-full px-4 text-sm font-medium transition-[scale] active:scale-95"
				>
					{m.game_skip()}
				</button>
			)}
		</div>
	);
}

const DECK_CARD = "h-(--deck-h) w-[calc(var(--deck-h)*0.61)]";

export function Deck({ view, stage }: { view: View; stage: Stage }) {
	const places = usePlaces();
	const top = useRef<HTMLSpanElement>(null);
	useEffect(() => {
		places.deck = top.current!.getBoundingClientRect();
	});
	const empty = view.deckLen === 0;
	const lastCard = view.deckLen === 1;
	const depth = view.deckLen > 20 ? 3 : view.deckLen > 6 ? 2 : 1;
	const suit = m
		.game_briscola({ suit: view.briscola.suit })
		.replace(/^./, c => c.toUpperCase());
	return (
		<div className="flex shrink-0 flex-col gap-2">
			<div className="relative h-(--deck-h) w-[calc(var(--deck-h)*1.22)]">
				{/* The briscola lies sideways under the deck, until it is drawn as the last card. */}
				{!empty && stage !== "shuffle" && (
					<span className="absolute top-0 left-[calc(var(--deck-h)*0.46)] h-(--deck-h) w-[calc(var(--deck-h)*0.61)] rotate-90">
						<MovingCard
							card={view.briscola}
							from={() => null}
							turn={stage === "deal"}
							delay={BRISCOLA_DELAY_S}
							className="h-full w-full"
							faceClassName="outline-signal outline-2 outline-offset-2"
						/>
					</span>
				)}
				{/* Once drawn, the briscola stays on the table as a faded mark, so its suit is never lost. */}
				{empty && (
					<span className="outline-text-faint/60 absolute top-0 left-[calc(var(--deck-h)*0.46)] h-(--deck-h) w-[calc(var(--deck-h)*0.61)] rotate-90 rounded-[14px] outline-2 outline-offset-2 outline-dashed">
						<CardFace card={view.briscola} className="h-full w-full opacity-45" />
					</span>
				)}
				{stage === "shuffle" && <Riffle />}
				{stage !== "shuffle" &&
					!empty &&
					!lastCard &&
					Array.from({ length: depth }, (_, i) => (
						<CardBack
							key={i}
							className={cn(DECK_CARD, "shadow-[0_2px_6px_rgb(0_0_0/0.5)]")}
							style={{ position: "absolute", top: -i * 2, left: -i * 2 }}
						/>
					))}
				<span
					ref={top}
					aria-hidden="true"
					className={cn(DECK_CARD, "pointer-events-none absolute top-0 left-0")}
				/>
			</div>
			<span className="text-[15px]">{suit}</span>
			<span className="text-text-soft -mt-1 text-sm">
				{empty
					? m.game_deck_empty()
					: lastCard
						? m.game_last_card()
						: m.game_deck({ count: view.deckLen })}
			</span>
		</div>
	);
}

/** The shuffle: the deck splits in two halves that slide apart and fall back together, twice. */
function Riffle() {
	const half = (side: -1 | 1) => (
		<motion.span
			className="absolute top-0 left-0"
			initial={{ x: 0 }}
			animate={{ x: [0, side * 34, side * 34, 0], rotate: [0, side * 4, side * 4, 0] }}
			transition={{ duration: SHUFFLE_S / 2, repeat: 1, ease: "easeInOut" }}
		>
			{[0, 1, 2].map(i => (
				<CardBack
					key={i}
					className={cn(DECK_CARD, "shadow-[0_2px_6px_rgb(0_0_0/0.5)]")}
					style={{ position: "absolute", top: -i * 2, left: -i * 2 }}
				/>
			))}
		</motion.span>
	);
	return (
		<>
			{half(-1)}
			{half(1)}
		</>
	);
}

/**
 * The cards in play: the trick in progress, or the one just won, which goes to the winner's pile. A card from a
 * hidden hand turns over on its way; `turnSeats` are those hands.
 */
export function TableCards({
	view,
	lastTrick,
	turnSeats = [BOT],
	trickMs = TRICK_MS,
}: {
	view: View;
	lastTrick: Trick | null;
	turnSeats?: number[];
	trickMs?: number;
}) {
	const places = usePlaces();
	const area = useRef<HTMLDivElement>(null);
	const cards = lastTrick ? lastTrick.cards : view.table;
	const leader = lastTrick ? lastTrick.leader : view.leader;
	const winner = lastTrick?.winner;
	useEffect(() => {
		if (winner === undefined) return;
		const timer = setTimeout(
			() => {
				playSound("take");
				for (const el of area.current?.querySelectorAll<HTMLElement>("[data-card]") ??
					[])
					sendToPile(el, places.piles[winner], winner === BOT);
			},
			Math.max(0, trickMs - TRAVEL_S * 1000 - 50)
		);
		return () => clearTimeout(timer);
	}, [winner, places, trickMs]);
	return (
		<div
			ref={area}
			className="flex min-h-[calc(var(--table-h)+32px)] flex-1 items-center justify-center"
		>
			{cards.map((card, i) => {
				const seat = (leader + i) % 2;
				return (
					<MovingCard
						key={card.index}
						card={card}
						turn={turnSeats.includes(seat)}
						sound="play"
						from={() =>
							seat === BOT ? places.botHand.at(-1) : places.hand.get(card.index)
						}
						className={cn(
							"h-(--table-h) w-[calc(var(--table-h)*0.61)]",
							seat === BOT ? "-translate-y-3 -rotate-6" : "translate-y-4 rotate-[5deg]",
							i > 0 && "-ml-[calc(var(--table-h)*0.2)]"
						)}
						faceClassName={cn(
							"card-lit transition-[outline-color] duration-200",
							winner === seat
								? "outline-signal outline-2 outline-offset-3"
								: "outline-transparent outline-2 outline-offset-3"
						)}
					/>
				);
			})}
		</div>
	);
}

/** Each player's pile of won tricks, face down, with the count. `names` are seat 0's and seat 1's. */
export function Piles({
	view,
	names = [m.game_you(), m.game_bot()],
}: {
	view: View;
	names?: [string, string];
}) {
	const places = usePlaces();
	return (
		<div className="hidden shrink-0 flex-col justify-between gap-4 self-stretch py-2 lg:flex">
			{[BOT, 0].map(seat => {
				const count = view.tricks.filter(t => t.winner === seat).length;
				return (
					<div key={seat} className="flex flex-col items-end gap-2 text-right">
						<span
							ref={el => {
								places.piles[seat] = el;
							}}
							className="relative h-[calc(var(--deck-h)*0.6)] w-[calc(var(--deck-h)*0.6*0.61)]"
						>
							{count === 0 ? (
								<span className="border-text-faint/50 absolute inset-0 rounded-[8px] border border-dashed" />
							) : (
								Array.from({ length: Math.min(count, 3) }, (_, i) => (
									<CardBack
										key={i}
										className="h-full w-full rounded-[8px] shadow-[0_2px_6px_rgb(0_0_0/0.5)]"
										style={{
											position: "absolute",
											top: -i * 2,
											left: -i * 2,
											rotate: `${(i - 1) * 4}deg`,
										}}
									/>
								))
							)}
						</span>
						<span className="text-[15px] leading-tight">
							{names[seat]}
							<br />
							<span className="text-text-soft text-sm">
								{count === 1 ? m.game_taken_one() : m.game_taken_many({ count })}
							</span>
						</span>
					</div>
				);
			})}
		</div>
	);
}

/** The bottom seat's hand: the player's cards to play, or a bot's, face down unless shown, when there is no `onPlay`. */
export function Hand({
	view,
	stage,
	canPlay,
	onPlay,
	faceDown = false,
}: {
	view: View;
	stage: Stage;
	canPlay: boolean;
	onPlay?: (card: Card) => void;
	faceDown?: boolean;
}) {
	const places = usePlaces();
	const buttons = useRef(new Map<number, HTMLElement>());
	useEffect(() => {
		places.hand = new Map(
			[...buttons.current].map(([index, el]) => [index, el.getBoundingClientRect()])
		);
	});
	// The row keeps its height when the hand is empty, at the end, so the table does not move.
	return (
		<div className="relative z-10 flex min-h-(--hand-h) justify-center gap-2.5 lg:gap-4">
			{stage !== "shuffle" &&
				view.hand.map((card, i) => (
					<motion.div
						layout
						transition={{ duration: 0.3 }}
						key={card.index}
						className="flex flex-col items-center gap-2"
					>
						<button
							type="button"
							ref={el => {
								if (el) buttons.current.set(card.index, el);
								else buttons.current.delete(card.index);
							}}
							disabled={!canPlay || !onPlay}
							onClick={() => onPlay?.(card)}
							// A bot's hidden hand must not read its cards out.
							aria-hidden={!onPlay}
							tabIndex={onPlay ? undefined : -1}
							aria-label={
								onPlay ? m.game_play_card({ card: cardName(card) }) : undefined
							}
							className="group relative rounded-[12px] transition-[translate,scale] duration-200 ease-out enabled:hover:-translate-y-4 enabled:hover:scale-[1.03] enabled:focus-visible:-translate-y-4 enabled:active:scale-[0.97] disabled:cursor-default"
						>
							<MovingCard
								card={card}
								turn={!faceDown}
								faceDown={faceDown}
								sound="deal"
								from={() => places.deck}
								delay={stage === "deal" ? dealDelay(0, i) : drawDelay(view, 0)}
								className="h-(--hand-h) w-[calc(var(--hand-h)*0.61)]"
								faceClassName="card-lit"
							/>
							<span
								aria-hidden="true"
								className="border-signal pointer-events-none absolute -inset-[5px] rounded-[16px] border-2 opacity-0 shadow-[0_0_0_5px_rgb(252_115_77/0.14),0_24px_44px_-14px_rgb(252_115_77/0.6)] transition-opacity duration-200 group-enabled:group-hover:opacity-100 group-enabled:group-focus-visible:opacity-100"
							/>
						</button>
						<kbd
							className={cn(
								"hidden font-mono text-sm transition-colors",
								onPlay && "lg:block",
								canPlay ? "text-text-soft" : "text-text-faint"
							)}
						>
							{i + 1}
						</kbd>
					</motion.div>
				))}
		</div>
	);
}
