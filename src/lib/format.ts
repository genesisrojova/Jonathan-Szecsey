const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const money = (n: number | null | undefined) => (n == null ? "" : usd.format(n));
export const pct = (n: number) => `${(n * 100).toFixed(3).replace(/\.?0+$/, "")}%`;
export function fmtDate(d: string | null | undefined) {
  if (!d) return "";
  const [y, m, day] = d.split("-");
  return `${m}/${day}/${y}`;
}
const clock = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
/** "Jun 10, 2027, 10:04 AM", Georgia time. */
export const historyTime = (d: Date) => clock.format(d);
export const todayISO = () => {
  // Jonathan is in Georgia (US Eastern).
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
};
