// How search reads what was typed. The same rules run on database entries (lib/search.ts turns them
// into SQL) and on the app's own pages, settings and Playbook.

/** `start`: only where a word begins. `whole`: only as a whole word. Otherwise anywhere in the text. */
export type Term = { text: string; at?: "start" | "whole" };

const SMALL_WORDS = new Set("a an the and or of for to from in on at by with my me i do does did how what where when who is are was were it this that can find show all".split(" "));

/** Letters folded so that "jalapeno" finds "Jalapeño" and "Johnnys" finds "Johnny's", with any kind of apostrophe. */
export const FOLD_FROM = "áàâäãéèêëíìîïóòôöõúùûüñç'’‘";
export const FOLD_TO = "aaaaaeeeeiiiiooooouuuunc";

export const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’‘]/g, "");

/** "tomatoes" -> "tomato", "berries" -> "berr", so one and many find each other. */
function singular(w: string) {
  if (w.length < 4 || !/^[a-z-]+$/.test(w) || /(ss|us|is)$/.test(w)) return w;
  if (/ies$/.test(w) && w.length > 4) return w.slice(0, -3);
  if (/(o|x|ch|sh|ss)es$/.test(w)) return w.slice(0, -2);
  return w.replace(/s$/, "");
}

export function parseQuery(q: string): Term[] {
  const words = fold(q.slice(0, 100))
    .split(/\s+/)
    .map((w) => w.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ""))
    .filter(Boolean);
  const useful = words.filter((w) => !SMALL_WORDS.has(w));
  return (useful.length ? useful : words).slice(0, 8).map((w): Term => {
    // A phone number, however it is written.
    if (/^[\d().-]+$/.test(w) && !/^\d{4}-\d\d?-\d\d?$/.test(w) && w.replace(/\D/g, "").length >= 7) return { text: w.replace(/\D/g, "") };
    // Numbers match from their first digit, so 100 finds 1001 but not 2100. One or two digits must match exactly (June 3).
    if (/^\d/.test(w)) return { text: w.replace(/,(?=\d{3})/g, ""), at: /^\d{1,2}$/.test(w) ? "whole" : "start" };
    // "paid" must not find "unpaid".
    if (w === "paid") return { text: w, at: "start" };
    const text = singular(w);
    // Very short words sit inside too many others ("owe" in "flowers").
    return text.length <= 3 ? { text, at: "start" } : { text };
  });
}

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");

export function matches(text: string, terms: Term[]) {
  const t = fold(text);
  return terms.every((m) => {
    if (!m.at) return t.includes(m.text);
    return new RegExp(`(?<![a-z0-9_])${escapeRegex(m.text).replace(/\\-/g, "-")}${m.at === "whole" ? "(?![a-z0-9_])" : ""}`).test(t);
  });
}
