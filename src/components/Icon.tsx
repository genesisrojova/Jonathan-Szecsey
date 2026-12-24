import {
  Basket, Bell, BookOpenText, CalendarDots, CaretLeft, CaretRight, ChatCircleText, ClockCounterClockwise, DotsThreeCircle, DownloadSimple, EnvelopeSimple, FilePdf, Files, GearSix,
  HandCoins, House, MagnifyingGlass, Percent, Plus, Receipt, SignOut, Storefront, Tag, Tractor, Truck, X,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";

// One icon family (Phosphor) for the whole app: two-tone for places, plain line for controls.
const ICONS: Record<string, PhosphorIcon> = {
  dashboard: House, sales: Basket, expenses: Receipt, mileage: Truck, equipment: Tractor, labor: HandCoins,
  customers: Storefront, prices: Tag, salesTax: Percent, deadlines: CalendarDots, cpa: Files, settings: GearSix, playbook: BookOpenText,
  mail: EnvelopeSimple, more: DotsThreeCircle, pdf: FilePdf, bell: Bell, history: ClockCounterClockwise, comment: ChatCircleText,
};
const CONTROLS: Record<string, PhosphorIcon> = { plus: Plus, download: DownloadSimple, chevron: CaretRight, back: CaretLeft, close: X, signOut: SignOut, search: MagnifyingGlass };

export function Icon({ name, className = "h-4 w-4", solid }: { name: string; className?: string; solid?: boolean }) {
  const Control = CONTROLS[name];
  if (Control) return <Control weight="bold" className={className} aria-hidden="true" />;
  const Place = ICONS[name];
  return Place ? <Place weight={solid ? "fill" : "duotone"} className={className} aria-hidden="true" /> : null;
}
