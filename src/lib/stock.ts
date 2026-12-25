import "server-only";
import { asc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { fmtDate, todayISO } from "./format";
import { logHistory, type Db, type Who } from "./history";
import { round2, sameUnit, withUnit } from "./stock-units";

// How many of each item are left. Nothing stores the number: it is worked out as
//   the last count + harvests added since - what was sold since,
// so changing or deleting a sale corrects it by itself.

export type StockLevel = {
  /** Below zero when more was sold than counted. Null when the item isn't counted, or needs a new count. */
  left: number | null;
  /** At or under the number he wants to be told about. */
  low: boolean;
  /** The item's unit was changed after the count, so the old number means nothing. */
  unitChanged: boolean;
  /** The last count. */
  counted: { qty: number; on: string; at: Date } | null;
  added: number;
  sold: number;
  /** Sold in another unit, so not taken off: "2 case". */
  otherUnits: string[];
};

type LevelRow = { id: number; unit: string | null; low_at: number; count_qty: number | null; count_unit: string | null; on_date: string | null; at: string | null; added: number };
type SoldRow = { price_id: number; unit: string | null; qty: number };

/** Every item's stock. `exceptSale` leaves one sale out, to show what that sale can take. */
export async function stockLevels(exceptSale?: number, tx: Pick<typeof db, "execute"> = db): Promise<Map<number, StockLevel>> {
  const lastCount = sql`(select distinct on (price_id) * from stock_entries where kind = 'count' order by price_id, id desc)`;
  const items = await tx.execute<LevelRow>(sql`
    select p.id, p.unit, coalesce(p.low_at, 0)::float8 as low_at, c.qty::float8 as count_qty, c.unit as count_unit, c.on_date::text, c.created_at as at,
      coalesce((select sum(a.qty) from stock_entries a where a.price_id = p.id and a.kind = 'added' and a.id > c.id), 0)::float8 as added
    from prices p left join ${lastCount} c on c.price_id = p.id`);
  // Produce delivered before the count was already gone when he counted. On the day itself, whichever was saved first decides.
  // Credits (below zero) are for produce that was already delivered, so they put nothing back.
  const sold = await tx.execute<SoldRow>(sql`
    select l.price_id, l.unit, sum(l.qty)::float8 as qty
    from sale_items l join sales s on s.id = l.sale_id join ${lastCount} c on c.price_id = l.price_id
    where s.amount >= 0 and s.id is distinct from ${exceptSale ?? null}::int
      and (s.date > c.on_date or (s.date = c.on_date and s.created_at > c.created_at))
    group by l.price_id, l.unit order by l.price_id, l.unit`);

  const levels = new Map<number, StockLevel>();
  for (const r of items.rows) {
    const counted = r.count_qty == null ? null : { qty: r.count_qty, on: r.on_date!, at: new Date(r.at!) };
    const unitChanged = !!counted && !sameUnit(r.count_unit, r.unit);
    const level: StockLevel = { left: null, low: false, unitChanged, counted, added: r.added, sold: 0, otherUnits: [] };
    if (counted && !unitChanged) {
      for (const l of sold.rows) {
        if (l.price_id !== r.id) continue;
        if (sameUnit(l.unit, r.unit)) level.sold += l.qty;
        else level.otherUnits.push(withUnit(l.qty, l.unit));
      }
      level.left = round2(counted.qty + r.added - level.sold);
      level.low = level.left <= r.low_at;
    }
    levels.set(r.id, level);
  }
  return levels;
}

export type StockTone = "green" | "red" | "amber" | "grey";

/** The stock of an item in a few words. */
export function stockLabel(level: StockLevel | undefined, unit: string | null): { text: string; tone: StockTone } {
  if (!level?.counted) return { text: "Not counted", tone: "grey" };
  if (level.unitChanged) return { text: "Count again", tone: "amber" };
  const left = level.left!;
  if (left < 0) return { text: `Sold ${withUnit(-left, unit)} too many`, tone: "red" };
  if (left === 0) return { text: "None left", tone: "amber" };
  return { text: `${level.low ? "Only " : ""}${withUnit(left, unit)} left`, tone: level.low ? "amber" : "green" };
}

/** "Counted 20 lb on 06/03/2027, added 5 lb, sold 8 lb since." */
export function stockStory(level: StockLevel | undefined, unit: string | null): string {
  if (!level?.counted) return "";
  if (level.unitChanged) return "You changed the unit after the last count. Count it again.";
  const parts = [`Counted ${withUnit(level.counted.qty, unit)} on ${fmtDate(level.counted.on)}`];
  if (level.added) parts.push(`added ${withUnit(level.added, unit)}`);
  if (level.sold) parts.push(`sold ${withUnit(level.sold, unit)}`);
  const other = level.otherUnits.length ? ` Sold in another unit and not taken off: ${level.otherUnits.join(", ")}.` : "";
  return `${parts.join(", ")}.${other}`;
}

/** Counts are typed as plain numbers. Empty is null. */
export function parseStock(raw: FormDataEntryValue | null, name: string): { qty: number | null; error?: string } {
  const s = typeof raw === "string" ? raw.replace(/[,\s]/g, "") : "";
  if (!s) return { qty: null };
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0 || n > 1_000_000) return { qty: null, error: `${name}: enter how many as a number, like 12 or 7.5.` };
  return { qty: round2(n) };
}

type Tx = Db & Pick<typeof db, "execute">;
export type StockChange = { priceId: number; kind: "count" | "added"; /** Null on a count: stop counting this item. */ qty: number | null };

/** Saves counts and harvests, and returns what each item had before and has now. */
export async function changeStock(tx: Tx, changes: StockChange[]) {
  const items = new Map((await tx.select().from(schema.prices).orderBy(asc(schema.prices.item))).map((p) => [p.id, p]));
  const before = await stockLevels(undefined, tx);
  const known = changes.filter((c) => items.has(c.priceId));
  if (!known.length) return [];
  await tx.insert(schema.stockEntries).values(
    known.map((c) => {
      // Adding a harvest to an item with no usable count starts its count.
      const kind = c.kind === "added" && before.get(c.priceId)?.left == null ? "count" : c.kind;
      return { priceId: c.priceId, kind, qty: c.qty, unit: items.get(c.priceId)!.unit, onDate: todayISO() };
    }),
  );
  const after = await stockLevels(undefined, tx);
  return known.map((c) => {
    const { item, unit } = items.get(c.priceId)!;
    return { priceId: c.priceId, item, from: stockLabel(before.get(c.priceId), unit).text, to: stockLabel(after.get(c.priceId), unit).text };
  });
}

/** Saves the Update stock page: one line in the history, whatever the number of items. */
export async function saveStockChanges(changes: StockChange[], who: Who) {
  await db.transaction(async (tx) => {
    const done = await changeStock(tx, changes);
    if (!done.length) return;
    const one = done.length === 1 ? done[0] : null;
    await logHistory(tx, who, {
      action: "changed", section: "prices", kind: "stock count",
      ...(one ? { entity: "prices" as const, recordId: one.priceId } : {}),
      title: one ? one.item : `${done.length} items`,
      details: done.map((d) => ({ label: d.item, from: d.from, to: d.to })),
    });
  });
}

/** The numbers at which he wants to be told an item is low. */
export async function saveLowAlerts(changes: { priceId: number; qty: number }[], who: Who) {
  await db.transaction(async (tx) => {
    const details = [];
    for (const { priceId, qty } of changes) {
      const [old] = await tx.select().from(schema.prices).where(eq(schema.prices.id, priceId)).for("update");
      if (!old || old.lowAt === qty) continue;
      await tx.update(schema.prices).set({ lowAt: qty, updatedAt: new Date() }).where(eq(schema.prices.id, priceId));
      details.push({ label: old.item, from: old.lowAt == null ? null : withUnit(old.lowAt, old.unit), to: withUnit(qty, old.unit) });
    }
    if (details.length) await logHistory(tx, who, { action: "changed", section: "prices", kind: "low-stock alert", title: details.length === 1 ? details[0].label : `${details.length} items`, details });
  });
}

/** The price list with what is left of each item, by name. */
export async function itemsWithStock(exceptSale?: number) {
  const [items, levels] = await Promise.all([db.select().from(schema.prices).orderBy(asc(schema.prices.item)), stockLevels(exceptSale)]);
  return items.map((p) => ({ ...p, stock: levels.get(p.id)! }));
}

export async function itemStock(priceId: number) {
  const [[item], levels] = await Promise.all([db.select({ unit: schema.prices.unit }).from(schema.prices).where(eq(schema.prices.id, priceId)), stockLevels()]);
  return { unit: item?.unit ?? null, level: levels.get(priceId) };
}
