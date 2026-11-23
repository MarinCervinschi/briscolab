import { cn } from "@/lib/cn";

/**
 * The lights behind a page (DESIGN.md, "Light and depth"): a dot grid that fades towards the edges and two pools of
 * light that drift slowly. `tone` says which light leads: blue for the pages that explain, both for the pages that
 * show a game. Decorative, behind everything, and still under reduced motion.
 */
export function Atmosphere({ tone = "duo" }: { tone?: "duo" | "data" | "signal" }) {
	const pool =
		"absolute rounded-full motion-reduce:animate-none [animation-direction:alternate] [animation-iteration-count:infinite] [animation-timing-function:ease-in-out]";
	const blue =
		"bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-data)_30%,transparent),transparent)]";
	const orange =
		"bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-signal)_19%,transparent),transparent)]";
	return (
		<div
			aria-hidden="true"
			className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
		>
			<div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,color-mix(in_oklab,var(--color-text)_11%,transparent)_1px,transparent_0)] [mask-image:radial-gradient(ellipse_at_50%_25%,black_10%,transparent_78%)] [background-size:28px_28px]" />
			<div
				className={cn(
					pool,
					"-top-[32%] -left-[18%] h-[85%] w-[72%] [animation-duration:26s] [animation-name:drift-a]",
					tone === "signal" ? orange : blue
				)}
			/>
			<div
				className={cn(
					pool,
					"top-[28%] -right-[22%] h-[80%] w-[62%] [animation-duration:34s] [animation-name:drift-b]",
					tone === "data" ? blue : orange
				)}
			/>
		</div>
	);
}
