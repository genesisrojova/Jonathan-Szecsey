// The playbook web page at /guide: the Playbook on one page, for reading and commenting.
// It uses the Playbook's own words and pictures, except the ones below that read better for someone new.

import { findTopic, GROUPS, type PlaybookTopic } from "./playbook";

const WORDS: Record<string, string> = {
  "The tax set-aside is a rough guess. Your CPA gives you the real number.": "The tax set-aside is an estimate to help you save. Your CPA gives you the real number.",
  "The 2027 rate is a placeholder until the IRS publishes it.": "When the IRS publishes a new rate, add it at the bottom of the Mileage page.",
  "The app uses these for the tax set-aside and the 1099 limit. They are starting guesses until your CPA confirms them. Tap Save business info when you are done.":
    "The app uses these for the tax set-aside and the 1099 limit. Ask your CPA for the right rates for you, then tap Save business info.",
};

/** These have their own picture in public/guide-shots. All others come from public/playbook-shots. */
const OWN_SHOTS = new Set([
  "deadlines-3", "labor-1", "labor-4", "mileage-1", "mileage-3", "mileage-4", "mileage-wide",
  "sales-5", "salesTax-2", "salesTax-3", "settings-2", "settings-3", "start-wide",
]);

export const guideShot = (shot: string) => `/${OWN_SHOTS.has(shot) ? "guide-shots" : "playbook-shots"}/${shot}.jpg`;

const words = (s: string) => WORDS[s] ?? s;

const guideTopic = (key: string): PlaybookTopic => {
  const t = findTopic(key)!;
  return { ...t, goodToKnow: t.goodToKnow.map(words), steps: t.steps.map((s) => ({ ...s, text: words(s.text) })) };
};

export const GUIDE = GROUPS.map((g) => ({ ...g, topics: g.topics.map(guideTopic) }));

/**
 * Where a comment is pinned. Each part of the page has a name like "shot:sales-1" in its data-spot,
 * and the comment keeps that name plus how far across and down it is, so the pin lands right on any screen size.
 */
export function describeSpot(spot: string | null): { label: string; shot?: string; wide?: boolean } | null {
  if (!spot) return { label: "The whole page" };
  if (spot === "top") return { label: "Top of the page" };
  if (spot === "first") return { label: "The first time, go in this order" };
  if (spot === "end") return { label: "End of the page" };
  const [kind, id] = spot.split(":");
  if (kind === "group") return GUIDE.some((g) => g.title === id) ? { label: id } : null;
  for (const t of GUIDE.flatMap((g) => g.topics)) {
    if (kind === "topic" && t.key === id) return { label: t.title };
    if (kind === "tips" && t.key === id) return { label: `${t.title}, Good to know` };
    const step = t.steps.find((s) => s.shot === id);
    if (step && kind === "step") return { label: `${t.title}, ${step.title}` };
    if (step && kind === "shot") return { label: `${t.title}, picture of “${step.title}”`, shot: guideShot(id), wide: step.wide };
  }
  return null;
}
