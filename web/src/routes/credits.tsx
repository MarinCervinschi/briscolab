import { createFileRoute } from "@tanstack/react-router";

import { Atmosphere } from "@/components/atmosphere";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { pageTitle } from "@/lib/title";
import { m } from "@/paraglide/messages";

import credits from "../../public/cards/credits.json";

export const Route = createFileRoute("/credits")({
	head: () => ({ meta: [{ title: pageTitle(m.credits_title()) }] }),
	component: Credits,
});

function Credits() {
	return (
		<div className="mx-auto flex min-h-dvh max-w-6xl flex-col gap-10 px-4 py-6 sm:px-8">
			<Atmosphere tone="data" />
			<SiteHeader />
			<main
				id="main"
				tabIndex={-1}
				className="flex flex-col gap-[inherit] focus:outline-none"
			>
				<div className="flex flex-col gap-3 pt-2 sm:pt-6">
					<h1 className="rise-in text-[clamp(2.5rem,6vw,4.25rem)] leading-none font-bold tracking-[-0.045em]">
						{m.credits_title()}
					</h1>
					<p
						className="rise-in text-text-soft text-lg"
						style={{ "--rise": 1 } as React.CSSProperties}
					>
						{m.credits_lead()}
					</p>
				</div>
				<div className="grid gap-6 lg:grid-cols-3">
					<section
						data-spot=""
						className="panel flex flex-col gap-3 rounded-[28px] p-5 sm:p-7"
					>
						<h2 className="text-2xl font-semibold">{m.credits_bots_title()}</h2>
						<p className="leading-relaxed">
							{m.credits_bots_body()}{" "}
							<a href="https://bottts.com/" className="underline underline-offset-4">
								Bottts
							</a>
							, Pablo Stanley ·{" "}
							<a
								href="https://www.dicebear.com/"
								className="underline underline-offset-4"
							>
								DiceBear
							</a>
							.
						</p>
					</section>

					<section
						data-spot=""
						className="panel flex flex-col gap-3 rounded-[28px] p-5 sm:p-7"
					>
						<h2 className="text-2xl font-semibold">{m.credits_sound_title()}</h2>
						<p className="leading-relaxed">
							{m.credits_sound_body()}{" "}
							<a
								href="https://kenney.nl/assets/casino-audio"
								className="underline underline-offset-4"
							>
								Casino Audio
							</a>
							, Kenney (
							<a
								href="https://creativecommons.org/publicdomain/zero/1.0/"
								className="underline underline-offset-4"
							>
								CC0
							</a>
							).
						</p>
					</section>

					<section
						data-spot=""
						className="panel flex flex-col gap-3 rounded-[28px] p-5 sm:p-7"
					>
						<h2 className="text-2xl font-semibold">{m.credits_code_title()}</h2>
						<p className="leading-relaxed">
							{m.credits_code_body()}{" "}
							<a
								href="https://github.com/MarinCervinschi/briscolab"
								className="[overflow-wrap:anywhere] underline underline-offset-4"
							>
								github.com/MarinCervinschi/briscolab
							</a>
						</p>
					</section>
				</div>
				<section
					data-spot=""
					className="panel flex flex-col gap-4 rounded-[28px] p-5 sm:p-7"
				>
					<h2 className="text-2xl font-semibold">{m.credits_cards_title()}</h2>
					<p className="max-w-[65ch] leading-relaxed">{m.credits_cards_body()}</p>
					<ul className="text-text-soft grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
						{credits.map(card => (
							<li key={card.file}>
								<a
									href={card.source}
									className="hover:text-text underline underline-offset-4"
								>
									{card.title.replace(/^File:/, "")}
								</a>{" "}
								· {card.author} · {card.licence}
							</li>
						))}
					</ul>
				</section>
			</main>
			<div className="mt-auto pt-8">
				<SiteFooter />
			</div>
		</div>
	);
}
