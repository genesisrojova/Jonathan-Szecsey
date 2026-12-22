import { twoStepStatus } from "@/lib/two-step";
import { fmtDate } from "@/lib/format";
import { TwoStepPanel } from "./TwoStepPanel";

/** Two-step sign-in for the person signed in: turn it on, or see and change it. */
export async function TwoStep({ userId, on }: { userId: number; on: boolean }) {
  const { devices, codesLeft } = await twoStepStatus(userId);
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" });
  return <TwoStepPanel on={on} codesLeft={codesLeft} devices={devices.map((d) => ({ id: d.id, label: d.label, here: d.here, last: fmtDate(day.format(d.lastSignIn)) }))} />;
}
