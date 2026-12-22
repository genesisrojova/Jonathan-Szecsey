import type { EntityKey } from "@/lib/entities";
import type { ArtName } from "./Art";

/** The illustration on each kind of record's add and edit page. */
export const ENTITY_ART: Record<EntityKey, ArtName> = {
  sales: "basket",
  expenses: "receipt",
  mileage: "truck",
  equipment: "tractor",
  labor: "farmer",
  workers: "farmer",
  customers: "chef",
  prices: "carrot",
  deadlines: "calendar",
};
