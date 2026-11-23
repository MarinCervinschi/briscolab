import { motion, useReducedMotion } from "motion/react";

import type { Reasoning } from "@/engine/types";
import { cardImage } from "@/lib/cards";
import { m } from "@/paraglide/messages";

type Network = Extract<Reasoning, { kind: "network" }>;

const INPUTS = [
	m.network_input_hand,
	m.network_input_table,
	m.network_input_played,
	m.network_input_known,
	m.network_input_briscola,
	m.network_input_points,
	m.network_input_opponent_points,
	m.network_input_deck,
	m.network_input_leads,
];

// The picture's frame. The nodes start below the row of layer names; the inputs' column and the cards' are fixed,
// and the hidden layers are spread between them, however many the network has. The compact picture has no names.
const FULL = { width: 360, height: 214, top: 34, bottom: 10, firstX: 92, lastX: 318 };
const COMPACT = { width: 240, height: 170, top: 8, bottom: 8, firstX: 8, lastX: 172 };
// The gap between one layer lighting up and the next.
const STEP_S = 0.22;

/** Where the `count` nodes of a column sit, spread down the picture. */
function rows(count: number, { height, top, bottom }: typeof FULL): number[] {
	const span = height - top - bottom;
	const middle = top + span / 2;
	if (count === 1) return [middle];
	const gap = Math.min(span / (count - 1), 60);
	const start = middle - (gap * (count - 1)) / 2;
	return Array.from({ length: count }, (_, i) => start + i * gap);
}

/**
 * The network at work on one move: what goes in, a few of its neurons, and the probability of each card, lit layer
 * after layer. The cards are not named, so it gives nothing of the bot's hand away.
 */
export function NetworkView({
	reasoning,
	compact = false,
}: {
	reasoning: Network;
	/** A small picture: no names for the inputs and the layers, and each card drawn beside its probability. */
	compact?: boolean;
}) {
	const frame = compact ? COMPACT : FULL;
	const { width, height, firstX, lastX } = frame;
	const still = useReducedMotion() ?? false;
	const pick = reasoning.cards.reduce(
		(best, c, i) => (c.probability > reasoning.cards[best].probability ? i : best),
		0
	);
	const layers = [
		reasoning.inputs,
		...reasoning.hidden,
		reasoning.cards.map(c => c.probability),
	];
	const ys = layers.map(layer => rows(layer.length, frame));
	const last = layers.length - 1;
	const xs = layers.map((_, l) => firstX + ((lastX - firstX) * l) / last);
	const key = reasoning.cards.map(c => `${c.card.index}:${c.probability}`).join(",");

	return (
		<figure className="flex flex-col gap-2">
			<svg
				key={key}
				viewBox={`0 0 ${width} ${height}`}
				className="w-full"
				role="img"
				aria-label={m.reasoning_network_cards()}
			>
				{layers
					.slice(1)
					.map((layer, l) =>
						layers[l].flatMap((from, i) =>
							layer.map((to, j) => (
								<motion.line
									key={`${l}-${i}-${j}`}
									x1={xs[l]}
									y1={ys[l][i]}
									x2={xs[l + 1]}
									y2={ys[l + 1][j]}
									stroke="var(--color-data)"
									strokeWidth={0.75}
									initial={still ? false : { pathLength: 0, opacity: 0 }}
									animate={{ pathLength: 1, opacity: 0.04 + 0.5 * from * to }}
									transition={{ duration: 0.3, delay: l * STEP_S + 0.1 }}
								/>
							))
						)
					)}
				{layers.map((layer, l) =>
					layer.map((value, i) => {
						const output = l === last;
						return (
							<motion.circle
								key={`${l}-${i}`}
								cx={xs[l]}
								cy={ys[l][i]}
								r={output ? 7 : 5}
								fill={
									output && i === pick ? "var(--color-signal)" : "var(--color-data)"
								}
								stroke="var(--color-raised)"
								strokeWidth={1.5}
								initial={still ? false : { fillOpacity: 0 }}
								animate={{ fillOpacity: Math.max(0.08, value) }}
								transition={{ duration: 0.25, delay: l * STEP_S }}
							/>
						);
					})
				)}
				{!compact &&
					(
						[
							{ x: firstX + 5, anchor: "end", text: m.network_inputs() },
							{
								x: (firstX + lastX) / 2,
								anchor: "middle",
								text: m.network_neurons(),
							},
							{ x: lastX - 7, anchor: "start", text: m.network_cards() },
						] as const
					).map(({ x, anchor, text }) => (
						<text
							key={text}
							x={x}
							y={12}
							textAnchor={anchor}
							dominantBaseline="central"
							fontSize={11}
							fontWeight={600}
							fill="var(--color-text)"
						>
							{text}
						</text>
					))}
				{!compact &&
					INPUTS.map((label, i) => (
						<text
							key={i}
							x={firstX - 10}
							y={ys[0][i]}
							textAnchor="end"
							dominantBaseline="central"
							fontSize={10}
							fill="var(--color-text-soft)"
						>
							{label()}
						</text>
					))}
				{reasoning.cards.map((c, i) => (
					<motion.g
						key={c.card.index}
						initial={still ? false : { opacity: 0 }}
						animate={{ opacity: 1 }}
						transition={{ duration: 0.25, delay: last * STEP_S }}
					>
						{/* A small picture has room for the cards themselves, where the hand is already shown. */}
						{compact && (
							<>
								<rect
									x={lastX + 11}
									y={ys[last][i] - 14}
									width={17}
									height={28}
									rx={2}
									fill="var(--color-paper)"
								/>
								<image
									href={cardImage(c.card)}
									x={lastX + 12.5}
									y={ys[last][i] - 12}
									width={14}
									height={24}
								/>
							</>
						)}
						<text
							x={lastX + (compact ? 32 : 12)}
							y={ys[last][i]}
							dominantBaseline="central"
							fontSize={11}
							fontFamily="var(--font-mono)"
							fill={i === pick ? "var(--color-signal)" : "var(--color-text-soft)"}
						>
							{m.reasoning_probability({ percent: Math.round(c.probability * 100) })}
						</text>
					</motion.g>
				))}
			</svg>
			{!compact && (
				<figcaption className="text-text-soft text-sm leading-relaxed">
					{m.network_caption({
						shown: reasoning.hidden[0]?.length ?? 0,
						width: reasoning.width,
					})}
				</figcaption>
			)}
		</figure>
	);
}
