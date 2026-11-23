/**
 * A whole number as the site writes it, in both languages: digits in threes from 10 000 up, set apart by a space
 * that does not break, and a four-digit number as it is.
 */
export const count = (x: number) =>
	Math.abs(x) < 10_000 ? String(x) : String(x).replace(/\B(?=(\d{3})+$)/g, " ");
