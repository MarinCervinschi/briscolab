import { type ReactNode, useEffect, useRef, useState } from "react";

import { BotAvatar } from "@/components/bot-avatar";
import { SearchTree } from "@/components/exhibits/search-tree";
import { CardFace } from "@/components/game/card";
import { NetworkView } from "@/components/game/network-view";
import { CardRowList, cardRows } from "@/components/game/reasoning-view";
import {
	ArrowRightIcon,
	NetworkIcon,
	RuleIcon,
	TargetIcon,
	TreeIcon,
} from "@/components/icons";
import { type SearchTrace, answerOf, featured, loadIsmctsTrace } from "@/exhibits";
import { type BotId, botName } from "@/lib/bots";
import { theCard } from "@/lib/cards";
import { cn } from "@/lib/cn";
import { ruleSentence } from "@/lib/game/reasoning";
import { useInView, usePlayback } from "@/lib/motion";
import { m } from "@/paraglide/messages";
import { localizeHref } from "@/paraglide/runtime";

/**
 * "Four ways to choose a card" (DESIGN.md, "Landing"): four panels that pile up as the page scrolls. Each reads
 * the featured hand its own way: a rule, a search, a network, and at last, with the deck empty, the exact count.
 */
export function Ways() {
	const section = useRef<HTMLElement>(null);
	const inView = useInView(section, 0.1);
	const [trace, setTrace] = useState<SearchTrace | null>(null);
	useEffect(() => {
		// Without the recording the panel keeps its empty frame: the text beside it says what the search does.
		if (inView && !trace) loadIsmctsTrace().then(setTrace, () => {});
	}, [inView, trace]);

	const hand = featured.view.hand;
	const hard = answerOf(featured, "hard", "rule");
	const ppo = answerOf(featured, "ppo", "network");
	const end = featured.endgame;

	return (
		<section
			ref={section}
			aria-labelledby="ways-title"
			className="flex flex-col gap-10 px-4 py-24 sm:px-8 lg:gap-14 lg:py-36"
		>
			<h2
				id="ways-title"
				data-reveal
				className="max-w-[18ch] text-[clamp(2rem,3.6vw,3.75rem)] leading-[1.05] font-bold tracking-[-0.035em]"
			>
				<span data-rise className="block">
					{m.landing_ways_title()}
				</span>
			</h2>
			<ol className="group/ways flex flex-col gap-6">
				<Way
					order={0}
					icon={<RuleIcon size={30} />}
					clause={m.landing_way_rule()}
					text={m.landing_way_rule_text()}
					bots={["greedy", "hard"]}
					article="hard"
				>
					{hard && (
						<div className="[container-type:inline-size] w-full">
							<div className="mx-auto flex w-fit max-w-full flex-col gap-6 [--w:min((100cqw_-_1.5rem)_/_3,5.25rem)] sm:[--w:min((100cqw_-_1.5rem)_/_3,6.4rem)]">
								<div className="flex gap-3">
									{hand.map(card => (
										<CardFace
											key={card.index}
											card={card}
											className={cn(
												"card-lit h-[calc(var(--w)/0.61)] w-(--w) outline-2 outline-offset-3",
												card.index === hard.card
													? "outline-signal"
													: "opacity-55 outline-transparent"
											)}
										/>
									))}
								</div>
								<p className="max-w-sm text-xl leading-snug">
									{ruleSentence(hard.reasoning)}
								</p>
							</div>
						</div>
					)}
				</Way>
				<Way
					order={1}
					icon={<TreeIcon size={30} />}
					clause={m.landing_way_search()}
					text={m.landing_way_search_text()}
					bots={["pimc", "ismcts"]}
					article="ismcts"
				>
					<GrowingTree trace={trace} />
				</Way>
				<Way
					order={2}
					icon={<NetworkIcon size={30} />}
					clause={m.landing_way_network()}
					text={m.landing_way_network_text()}
					bots={["ppo"]}
					article="ppo"
				>
					{ppo && (
						<div className="flex w-full flex-col gap-3">
							<NetworkView
								key={inView ? "on" : "off"}
								reasoning={ppo.reasoning}
								compact
							/>
							<p className="text-text-soft text-sm">
								{m.landing_plays({
									card: theCard(hand.find(c => c.index === ppo.card)!),
								})}
							</p>
						</div>
					)}
				</Way>
				<Way
					order={3}
					hot
					icon={<TargetIcon size={30} />}
					clause={m.landing_way_exact()}
					text={m.landing_way_exact_text()}
					bots={["endgame", "pimc", "ismcts", "ppo"]}
					article="endgame"
				>
					{end && (
						<div className="flex w-full flex-col gap-5">
							<CardRowList {...cardRows(end.reasoning)} notch />
							<p className="text-text-soft text-sm leading-snug">
								{m.landing_way_exact_note({
									seed: featured.seed,
									trick: end.view.tricks.length + 1,
								})}
							</p>
						</div>
					)}
				</Way>
			</ol>
		</section>
	);
}

/** The search tree of the featured hand, growing over five seconds each time it comes on screen, then at rest. */
function GrowingTree({ trace }: { trace: SearchTrace | null }) {
	const box = useRef<HTMLDivElement>(null);
	const inView = useInView(box, 0.6);
	const progress = usePlayback(inView && trace !== null, 5, 0, false);
	const iterations = trace
		? Math.max(1, Math.ceil(progress * trace.iterations.length))
		: 0;
	return (
		<div ref={box} className="flex w-full flex-col gap-4">
			{trace ? (
				<SearchTree trace={trace} iterations={iterations} className="h-56 sm:h-72" />
			) : (
				<div className="h-56 sm:h-72" />
			)}
			<p className="text-text-soft text-sm tabular-nums">
				{m.landing_way_tree({
					nodes: trace
						? trace.nodes.filter(
								(_, id) =>
									id > 0 &&
									trace.iterations.findIndex(i => i.path.includes(id)) < iterations
							).length
						: 0,
					iterations,
				})}
			</p>
		</div>
	);
}

/** One way: what it does on the left, the hand read that way on the right. On desktop it stays under the top
 * of the window while the next one slides over it. */
function Way({
	order,
	hot = false,
	icon,
	clause,
	text,
	bots,
	article,
	children,
}: {
	order: number;
	hot?: boolean;
	icon: ReactNode;
	clause: string;
	text: string;
	bots: BotId[];
	article: BotId;
	children: ReactNode;
}) {
	return (
		<li
			data-reveal
			// The panels pile up as the page scrolls. With the keyboard inside them they lie flat again, so the one
			// that has the focus is never under the next.
			className="lg:sticky lg:group-has-[:focus-visible]/ways:static"
			style={{ top: `calc(5.5rem + ${order} * 1.25rem)` }}
		>
			<article
				data-rise
				data-spot=""
				className={cn(
					"panel grid grid-cols-[minmax(0,1fr)] gap-x-12 gap-y-8 rounded-[32px] p-6 sm:p-10 lg:min-h-[27rem] lg:grid-cols-2 lg:items-center",
					hot && "panel-hot"
				)}
			>
				<div className="flex flex-col gap-5">
					<span className={hot ? "text-signal-ink" : "text-data"}>{icon}</span>
					<h3 className="text-[clamp(1.75rem,2.8vw,2.75rem)] leading-[1.08] font-bold tracking-[-0.03em]">
						{clause}
					</h3>
					<p className="max-w-md text-lg leading-relaxed">{text}</p>
					<div className="flex flex-wrap items-center gap-x-5 gap-y-3 pt-1">
						<ul className="flex items-center -space-x-1.5">
							{bots.map(bot => (
								<li key={bot} title={botName(bot)}>
									<BotAvatar
										bot={bot}
										className="bg-surface ring-surface size-9 rounded-full ring-2"
									/>
								</li>
							))}
						</ul>
						<a
							href={localizeHref(`/lab/${article}`)}
							className="group flex min-h-11 items-center gap-2 text-[17px] font-medium underline underline-offset-4"
						>
							{m.arena_article({ bot: botName(article) })}
							<ArrowRightIcon
								size={18}
								className="transition-transform group-hover:translate-x-1"
							/>
						</a>
					</div>
				</div>
				<div
					data-ui
					className="bg-ground/70 grid min-h-64 place-items-center rounded-[24px] p-5 sm:p-7"
				>
					{children}
				</div>
			</article>
		</li>
	);
}
