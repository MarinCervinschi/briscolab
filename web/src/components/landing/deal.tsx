import { useEffect, useRef, useState } from "react";

import { Link } from "@tanstack/react-router";

import { BotAvatar } from "@/components/bot-avatar";
import { HandTable } from "@/components/exhibits/hand-table";
import { CardFace } from "@/components/game/card";
import { DiceIcon, PlayIcon } from "@/components/icons";
import { Engine } from "@/engine/client";
import { type Answer, CONSULTED, LEADER } from "@/engine/consult";
import type { Card } from "@/engine/types";
import { type Consultation, featured, loadExamples } from "@/exhibits";
import { EXAMPLE_SEEDS } from "@/exhibits/seeds";
import { botName } from "@/lib/bots";
import { theCard } from "@/lib/cards";
import { cn } from "@/lib/cn";
import {
	bestSampled,
	mostLikely,
	mostVisited,
	ruleSentence,
} from "@/lib/game/reasoning";
import { m } from "@/paraglide/messages";

// A seed is typed as up to nine digits: every such number is a deal.
const MAX_DIGITS = 9;
const TYPING_PAUSE_MS = 500;

/**
 * "Smazzata 2026" (DESIGN.md, "Landing"): the heading is a number to type. Hard leads that deal, and each consulted
 * bot answers the same card. The hands the page ships with answer at once; any other number starts the engine.
 */
export function Deal() {
	const [text, setText] = useState(String(featured.seed));
	const [shown, setShown] = useState<Consultation>(featured);
	const [error, setError] = useState<string | null>(null);
	const engine = useRef<Engine | null>(null);
	const recorded = useRef(new Map<number, Consultation>([[featured.seed, featured]]));
	// The latest seed asked for: answers to an older one are ignored. The ref is for the engine's late callbacks.
	const [wanted, setWanted] = useState(featured.seed);
	const latest = useRef(featured.seed);
	const onScreen = useRef(featured.seed);
	useEffect(() => {
		onScreen.current = shown.seed;
	}, [shown.seed]);

	useEffect(() => {
		void loadExamples().then(examples => {
			for (const example of examples) recorded.current.set(example.seed, example);
		});
		return () => engine.current?.terminate();
	}, []);

	const show = (seed: number) => {
		latest.current = seed;
		setWanted(seed);
		setError(null);
		const known = recorded.current.get(seed);
		if (known) return setShown(known);
		engine.current ??= new Engine();
		engine.current
			.consult(seed, {
				position: position => setShown({ ...position, answers: [] }),
				answer: answer =>
					setShown(current =>
						current.seed === seed
							? { ...current, answers: [...current.answers, answer] }
							: current
					),
			})
			.catch((e: unknown) => {
				if (latest.current !== seed) return;
				setError(e instanceof Error ? e.message : String(e));
				// Nothing is loading any more: the hand on screen is again the one asked for.
				latest.current = onScreen.current;
				setWanted(onScreen.current);
			});
	};

	// A typed number is shown once the typing pauses.
	useEffect(() => {
		const seed = Number(text);
		if (text === "" || seed === latest.current) return;
		const timer = setTimeout(() => show(seed), TYPING_PAUSE_MS);
		return () => clearTimeout(timer);
		// `show` reads only refs and setters.
	}, [text]);

	const pick = (seed: number) => {
		setText(String(seed));
		show(seed);
	};
	// Until the engine sends the new hand, the last one stays on screen, dimmed.
	const waiting = shown.seed !== wanted;
	const loading = waiting || shown.answers.length < CONSULTED.length;

	return (
		<section
			data-reveal
			aria-labelledby="deal-title"
			className="flex flex-col gap-10 px-4 py-24 sm:px-8 lg:gap-14 lg:pt-20 lg:pb-40"
		>
			<div className="flex flex-col gap-6 lg:gap-10">
				<h2
					id="deal-title"
					data-rise
					className="flex flex-wrap items-baseline gap-x-[0.22em] text-[clamp(2.75rem,8vw,8.25rem)] leading-none font-bold tracking-[-0.045em]"
				>
					<label htmlFor="deal-seed">{m.landing_deal_label()}</label>
					{/* Wide enough for nine digits: where they do not fit beside the word, the number goes under it. */}
					<span className="relative min-w-[5.2em] flex-1 font-mono font-medium tracking-[-0.06em]">
						<input
							id="deal-seed"
							inputMode="numeric"
							autoComplete="off"
							aria-label={m.landing_deal_input()}
							value={text}
							onChange={e =>
								setText(e.target.value.replace(/\D/g, "").slice(0, MAX_DIGITS))
							}
							onKeyDown={e => e.key === "Enter" && text !== "" && show(Number(text))}
							className="peer caret-signal focus-visible:border-text w-full border-b-[0.06em] border-transparent bg-transparent outline-none"
						/>
						{/* The block caret, where the number ends, while the field is not being typed in. */}
						<span
							aria-hidden="true"
							className="bg-signal pointer-events-none absolute top-[0.12em] bottom-[0.12em] w-[0.08em] animate-[caret_1.1s_steps(1)_4] peer-focus:hidden motion-reduce:animate-none"
							style={{ left: `calc(${text.length} * (1ch - 0.06em) + 0.1em)` }}
						/>
					</span>
				</h2>
				<p data-rise className="max-w-[34ch] text-2xl leading-snug">
					{m.landing_deal_lead()}
				</p>
			</div>

			<div
				data-rise
				className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start"
			>
				<div className={cn("transition-opacity", waiting && "opacity-50")}>
					<HandTable position={shown} />
				</div>
				<div className="flex flex-col gap-4">
					<Answers
						consultation={shown}
						loading={loading}
						waiting={waiting}
						failed={error !== null}
					/>
					{error && (
						<p
							role="alert"
							className="flex flex-wrap items-center gap-x-4 gap-y-2 px-1 text-[15px]"
						>
							<span className="flex items-center gap-2">
								<span className="bg-signal size-2 shrink-0 rounded-full" />
								{m.landing_deal_error({ message: error })}
							</span>
							<button
								type="button"
								onClick={() => text !== "" && show(Number(text))}
								className="bg-raised h-11 rounded-full px-5 font-semibold transition-[scale] active:scale-95"
							>
								{m.landing_deal_retry()}
							</button>
						</p>
					)}
					<p className="text-text-soft max-w-xl px-1 text-sm leading-relaxed">
						{m.landing_deal_endgame()}
					</p>
				</div>
			</div>

			<div data-rise className="flex flex-wrap items-center gap-x-2 gap-y-2 text-lg">
				<span className="text-text-soft mr-2">{m.landing_deal_try()}</span>
				{EXAMPLE_SEEDS.map(seed => (
					<button
						key={seed}
						type="button"
						aria-label={`${m.landing_deal_label()} ${seed}`}
						onClick={() => pick(seed)}
						className="bg-raised h-11 rounded-full px-5 font-mono transition-[scale,box-shadow] hover:shadow-(--glow-data) active:scale-95"
					>
						{seed}
					</button>
				))}
				<button
					type="button"
					onClick={() =>
						pick(crypto.getRandomValues(new Uint32Array(1))[0] % 10 ** MAX_DIGITS)
					}
					className="flex h-11 items-center gap-2 px-3 underline underline-offset-4"
				>
					<DiceIcon />
					{m.landing_deal_random()}
				</button>
			</div>
		</section>
	);
}

function Answers({
	consultation,
	loading,
	waiting,
	failed,
}: {
	consultation: Consultation;
	/** Some bot has not answered yet. */
	loading: boolean;
	/** The hand on screen is the one before: the engine has not sent the new one. */
	waiting: boolean;
	/** The engine stopped answering: a bot without an answer will not get one. */
	failed: boolean;
}) {
	const { view, answers, seed } = consultation;
	const cardOf = (index: number) => view.hand.find(card => card.index === index)!;
	// The card most bots play, once all have answered.
	let summary = waiting ? m.game_loading() : "";
	if (!loading) {
		const counts = new Map<number, number>();
		for (const { card } of answers) counts.set(card, (counts.get(card) ?? 0) + 1);
		const [top, count] = [...counts].reduce((a, b) => (b[1] > a[1] ? b : a));
		// A card is "the bots' card" only with a majority behind it.
		summary =
			count === answers.length
				? m.landing_deal_all({ card: theCard(cardOf(top)) })
				: count > answers.length / 2
					? m.landing_deal_some({ count, card: theCard(cardOf(top)) })
					: m.landing_deal_split({ cards: counts.size });
	}
	return (
		<div
			data-ui
			data-spot=""
			className={cn(
				"panel flex flex-col gap-1 rounded-[28px] p-2.5 transition-opacity sm:p-3",
				waiting && "opacity-50"
			)}
		>
			<p aria-live="polite" className="min-h-7 px-2.5 pt-2 text-lg font-semibold">
				{summary}
			</p>
			<ul className="flex flex-col">
				{CONSULTED.map(bot => {
					const answer = answers.find(a => a.bot === bot);
					return (
						<li
							key={bot}
							className="hover:bg-raised/50 flex min-h-[4.75rem] items-center gap-3 rounded-[20px] p-2.5 transition-colors"
						>
							<BotAvatar bot={bot} className="size-10" />
							<div className="flex min-w-0 flex-1 flex-col gap-0.5">
								<span className="font-semibold">{botName(bot)}</span>
								{answer ? (
									<span className="text-text-soft text-sm leading-snug">
										{reason(answer)}
									</span>
								) : failed ? (
									<span className="text-text-soft text-sm">
										{m.landing_deal_none()}
									</span>
								) : (
									<span className="text-text-soft animate-pulse text-sm motion-reduce:animate-none">
										{m.landing_deal_thinking()}
									</span>
								)}
							</div>
							{answer ? (
								<Played key={`${seed}-${answer.card}`} card={cardOf(answer.card)} />
							) : (
								<span className="border-text-faint/50 h-[3.9rem] w-[2.4rem] shrink-0 rounded-[6px] border border-dashed" />
							)}
							<Link
								to="/watch"
								search={{ bots: `${LEADER},${bot}`, seed }}
								aria-label={m.landing_deal_watch_label({
									bot: botName(bot),
									leader: botName(LEADER),
								})}
								title={m.landing_deal_watch()}
								className="bg-raised hover:bg-text hover:text-ground grid size-11 shrink-0 place-items-center rounded-full transition-[scale,background-color,color] active:scale-95"
							>
								<PlayIcon size={16} />
							</Link>
						</li>
					);
				})}
			</ul>
		</div>
	);
}

function Played({ card }: { card: Card }) {
	return (
		<span className="pop-in flex shrink-0 flex-col items-center">
			<CardFace
				card={card}
				className="card-lit h-[3.9rem] w-[2.4rem] rounded-[6px] [&_span]:hidden"
			/>
		</span>
	);
}

/** Why the bot plays its card, in one line, from its reasoning. */
function reason({ reasoning }: Answer): string {
	switch (reasoning.kind) {
		case "rule":
			return ruleSentence(reasoning);
		case "sampling":
			return m.landing_answer_sampling({
				points: Math.round(bestSampled(reasoning).expectedPoints),
				deals: reasoning.deals,
			});
		case "search": {
			const best = mostVisited(reasoning)!;
			return m.landing_answer_search({
				visits: best.visits,
				total: reasoning.iterations,
				points: Math.round(best.expectedPoints),
			});
		}
		case "network":
			return m.landing_answer_network({
				percent: Math.round(mostLikely(reasoning).probability * 100),
			});
		default:
			return "";
	}
}
