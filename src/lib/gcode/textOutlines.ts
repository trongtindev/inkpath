import { getTextOutlines } from "@/generated/commands";

const cache = new Map<string, string[]>();

function cacheKey(
	content: string,
	fontFamily: string,
	fontSizeMm: number,
	singleLine: boolean,
): string {
	return `${fontFamily}|${content}|${fontSizeMm}|${singleLine}`;
}

/**
 * Fetches glyph outlines from Rust (rustybuzz + ttf-parser — same path
 * GCode export uses, so canvas rendering is WYSIWYG-exact). When
 * `singleLine` is true, the Rust side renders via the bundled Hershey
 * vector font (single-stroke centerline paths) instead of the system
 * font. Cached in memory by `(fontFamily, content, fontSizeMm,
 * singleLine)` so re-renders don't re-vectorize. Cache entry is
 * cleared on error so retry is possible.
 *
 * `TextObjectNode` calls this in a debounced (300ms) `useEffect` so
 * typing doesn't spam IPC.
 */
export async function getTextOutlinesCached(
	content: string,
	fontFamily: string,
	fontSizeMm: number,
	singleLine: boolean,
): Promise<string[]> {
	const key = cacheKey(content, fontFamily, fontSizeMm, singleLine);
	const cached = cache.get(key);
	if (cached) return cached;

	const outlines = await getTextOutlines({
		content,
		fontFamily,
		fontSizeMm,
		singleLine,
	});
	cache.set(key, outlines);
	return outlines;
}

/** Clears the outline cache entry for the given text. */
export function clearTextOutlinesCache(
	content: string,
	fontFamily: string,
	fontSizeMm: number,
	singleLine: boolean,
): void {
	cache.delete(cacheKey(content, fontFamily, fontSizeMm, singleLine));
}
