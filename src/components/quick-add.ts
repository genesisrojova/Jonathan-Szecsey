import type { ArtName } from "./Art";

/** The four things Jonathan records most, in the order he does them. */
export const QUICK_ADD: { entity: string; label: string; art: ArtName; note: string }[] = [
  { entity: "sales", label: "Sale", art: "basket", note: "A delivery or invoice" },
  { entity: "expenses", label: "Expense", art: "receipt", note: "Snap the receipt" },
  { entity: "mileage", label: "Trip", art: "truck", note: "Miles for a delivery or errand" },
  { entity: "labor", label: "Help", art: "farmer", note: "Paid help on the farm" },
];
