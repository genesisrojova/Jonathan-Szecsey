import Image, { type StaticImageData } from "next/image";
import basket from "@/assets/art/basket.png";
import calendar from "@/assets/art/spiral_calendar.png";
import carrot from "@/assets/art/carrot.png";
import chef from "@/assets/art/cook.png";
import corn from "@/assets/art/ear_of_corn.png";
import envelope from "@/assets/art/envelope_with_arrow.png";
import farmer from "@/assets/art/farmer.png";
import folders from "@/assets/art/card_index_dividers.png";
import gear from "@/assets/art/gear.png";
import greens from "@/assets/art/leafy_green.png";
import label from "@/assets/art/label.png";
import receipt from "@/assets/art/receipt.png";
import rooster from "@/assets/art/rooster.png";
import statehouse from "@/assets/art/classical_building.png";
import sun from "@/assets/art/sun.png";
import tomato from "@/assets/art/tomato.png";
import tractor from "@/assets/art/tractor.png";
import truck from "@/assets/art/pickup_truck.png";

const ART = { basket, calendar, carrot, chef, corn, envelope, farmer, folders, gear, greens, label, receipt, rooster, statehouse, sun, tomato, tractor, truck } satisfies Record<string, StaticImageData>;

export type ArtName = keyof typeof ART;

/** A decorative 3D illustration. Size it with the class, e.g. "h-16 w-16". */
export function Art({ name, className = "h-16 w-16", eager }: { name: ArtName; className?: string; eager?: boolean }) {
  return <Image src={ART[name]} alt="" sizes="160px" loading={eager ? "eager" : undefined} className={`shrink-0 select-none ${className}`} />;
}
