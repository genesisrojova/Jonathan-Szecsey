// Small stock helpers used by both the server and the sale form.

/** Quantities are kept to 2 decimals, like the ones on a sale. */
export const round2 = (n: number) => Math.round(n * 100) / 100;

const ADD_ES = /^(bunch|box)$/i;
const ADD_S = /^(case|bag|pint|quart|tray|flat|head|basket|crate|bundle|jar|pack|clamshell|piece)$/i;

/** "12 lb", "1 box", "3 boxes". Things sold by the each are just "12". */
export function withUnit(qty: number, unit: string | null | undefined) {
  const n = round2(qty);
  const u = unit?.trim() ?? "";
  const text = n.toLocaleString("en-US");
  if (!u || /^(each|ea)$/i.test(u)) return text;
  return `${text} ${u}${n === 1 ? "" : ADD_ES.test(u) ? "es" : ADD_S.test(u) ? "s" : ""}`;
}

const SAME: Record<string, string> = { pound: "lb", ounce: "oz", ea: "each", piece: "each", pc: "each" };

function plain(unit: string) {
  const u = unit.trim().toLowerCase().replace(/\.$/, "");
  const one = u.replace(/(ch|sh|ss|x)es$/, "$1").replace(/([^s])s$/, "$1");
  return SAME[one] ?? one;
}

/** "lbs" and "lb" are the same unit. An empty unit goes along with any other. */
export const sameUnit = (a: string | null | undefined, b: string | null | undefined) => !a?.trim() || !b?.trim() || plain(a) === plain(b);

/** The item on the list that a typed name means. The same name can be listed twice, by the lb and by the case, so the unit decides. */
export function findItem<T extends { item: string; unit: string | null }>(list: T[], name: string, unit: string | null | undefined): T | undefined {
  const key = name.trim().toLowerCase();
  const named = key ? list.filter((p) => p.item.trim().toLowerCase() === key) : [];
  return named.find((p) => sameUnit(p.unit, unit)) ?? named[0];
}
