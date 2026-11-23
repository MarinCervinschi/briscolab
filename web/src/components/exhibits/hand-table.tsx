import { CardFace } from "@/components/game/card";
import { LEADER, type Position } from "@/engine/consult";
import { botName } from "@/lib/bots";
import { cn } from "@/lib/cn";
import { m } from "@/paraglide/messages";

/** A hand as the answering bot sees it: the card led, the briscola lying sideways, its three cards. */
export function HandTable({
	position,
	bare = false,
}: {
	position: Position;
	/** Without the panel around it and with smaller cards, to sit inside another figure. */
	bare?: boolean;
}) {
	const { view, lead } = position;
	const card = "h-[calc(var(--card-w)/0.61)] w-(--card-w)";
	const shadow = "card-lit";
	return (
		<div
			data-ui
			data-spot={bare ? undefined : ""}
			className={cn(
				// Three cards and their two gaps always fit the width this has, whatever holds it.
				"[container-type:inline-size] flex gap-x-8 gap-y-6",
				bare
					? "flex-wrap items-end [--card-w:min((100cqw_-_1.5rem)_/_3,3.75rem)] sm:[--card-w:min((100cqw_-_1.5rem)_/_3,6.5rem)]"
					: "panel flex-col rounded-[28px] p-5 [--card-w:min((100cqw_-_1.5rem)_/_3,7.25rem)] sm:p-7 lg:[--card-w:min((100cqw_-_1.5rem)_/_3,9.75rem)]"
			)}
		>
			<div className="flex items-end gap-6">
				<figure className="flex flex-col gap-2.5">
					<figcaption className="text-text-soft text-[15px]">
						{m.landing_deal_leads({ leader: botName(LEADER) })}
					</figcaption>
					<CardFace
						key={lead.index}
						card={lead}
						className={cn(card, shadow, "pop-in")}
					/>
				</figure>
				<figure className="flex flex-col gap-2.5">
					<figcaption className="text-text-soft text-[15px]">
						{m
							.game_briscola({ suit: view.briscola.suit })
							.replace(/^./, c => c.toUpperCase())}
					</figcaption>
					{/* Lying sideways, as under the deck. The box has the turned card's size, and the card is centred
					    in it by position, so it cannot spill over what is below. */}
					<span className="relative block h-(--card-w) w-[calc(var(--card-w)/0.61)]">
						<span className="absolute top-1/2 left-1/2 block -translate-1/2 rotate-90">
							<CardFace
								key={view.briscola.index}
								card={view.briscola}
								className={cn(
									card,
									"outline-signal shadow-[0_0_34px_-6px_var(--color-signal)] outline-2 outline-offset-2"
								)}
							/>
						</span>
					</span>
				</figure>
			</div>
			<figure className="flex flex-col gap-2.5">
				<figcaption className="text-text-soft text-[15px]">
					{m.landing_deal_hand()}
				</figcaption>
				<div className="flex gap-3">
					{view.hand.map((c, i) => (
						<span
							key={c.index}
							className="pop-in"
							style={{ animationDelay: `${i * 60}ms` }}
						>
							<CardFace card={c} className={cn(card, shadow)} />
						</span>
					))}
				</div>
			</figure>
		</div>
	);
}
