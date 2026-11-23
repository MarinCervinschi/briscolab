import { Link } from "@tanstack/react-router";

import { m } from "@/paraglide/messages";
import { localizeHref } from "@/paraglide/runtime";

export const REPOSITORY = "https://github.com/MarinCervinschi/briscolab";

/** The foot of the site pages: what this is, the other pages, the year, in one quiet line on desktop. With
 * `wordmark` the name stands over it at the full width of the page, lit by the sweep. */
export function SiteFooter({ wordmark = false }: { wordmark?: boolean }) {
	const link =
		"text-text inline-flex min-h-11 items-center underline-offset-4 hover:underline";
	return (
		<footer className="flex flex-col gap-6">
			{wordmark && (
				<p
					aria-hidden="true"
					// Its letters reach below its line, over the links: it lets every click through.
					className="text-sweep pointer-events-none text-center text-[19.5vw] leading-[0.85] font-bold tracking-[-0.06em] opacity-90 select-none"
				>
					Briscolab
				</p>
			)}
			<div className="text-text-soft flex flex-col gap-2 text-sm sm:grid sm:grid-cols-[1fr_auto_1fr] sm:items-baseline sm:gap-6">
				<span>{m.footer_about()}</span>
				<nav aria-label={m.footer_label()} className="flex flex-wrap gap-x-6">
					<Link to="/arena" className={link}>
						{m.nav_arena()}
					</Link>
					<Link to="/rules" className={link}>
						{m.nav_rules()}
					</Link>
					<a href={localizeHref("/lab")} className={link}>
						{m.nav_lab()}
					</a>
					<a href={REPOSITORY} className={link}>
						{m.footer_code()}
					</a>
					<Link to="/credits" className={link}>
						{m.home_credits()}
					</Link>
				</nav>
				<span className="font-mono sm:justify-self-end">2026</span>
			</div>
		</footer>
	);
}
