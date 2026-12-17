/** Accent-, case- and punctuation-insensitive form of a place name. */
export const normName = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();

/**
 * Place searches return their closest guess even for unrelated input (e.g.
 * "Tawang" → Nha Trang), so a result is used only when its name matches what
 * was typed: the same name, one of its words ("Delhi" → New Delhi), or a name
 * starting with the typed text.
 */
export function placeMatches(typed: string, name: string): boolean {
  const q = normName(typed);
  const n = normName(name);
  if (!q || !n) return false;
  return n === q || n.split(" ").includes(q) || (q.length >= 4 && n.startsWith(q));
}
