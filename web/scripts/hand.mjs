// The hand of three cards that Briscolab's icons and its link preview draw: two backs in the blue of the "Tavola
// tecnica" back, and the card being played in cantaloupe, with the line the bot keeps drawn on it.
export const GROUND = "#02070A";
export const PLATE = "#04121C";
export const DATA = "#0297DE";
export const SIGNAL = "#FC734D";

// In a 512 square. The backs are outlined only; the stroke thickens at small sizes so they still read.
export function hand({ stroke, tree }) {
	const card = (x, y, angle, extra) =>
		`<rect x="${x}" y="${y}" width="170" height="248" rx="20" transform="rotate(${angle} ${x + 85} ${y + 124})" ${extra}/>`;
	const branch = tree
		? `<g transform="rotate(14 323 228)" stroke="${GROUND}" stroke-width="10" stroke-linecap="round" fill="${GROUND}">` +
			`<line x1="323" y1="172" x2="292" y2="232"/><line x1="323" y1="172" x2="354" y2="232"/>` +
			`<line x1="354" y1="232" x2="340" y2="290"/><circle cx="323" cy="172" r="12"/>` +
			`<circle cx="354" cy="232" r="11"/><circle cx="340" cy="290" r="11"/><circle cx="292" cy="232" r="9"/></g>`
		: "";
	return (
		(tree
			? card(
					104,
					168,
					-16,
					`fill="${PLATE}" stroke="${DATA}" stroke-width="${stroke}" stroke-opacity="0.55"`
				)
			: "") +
		card(171, 136, 0, `fill="${PLATE}" stroke="${DATA}" stroke-width="${stroke}"`) +
		card(238, 104, 14, `fill="${SIGNAL}"`) +
		branch
	);
}
