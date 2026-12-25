import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { isNull } from "drizzle-orm";
import { createGuideLink, endGuideLink } from "@/app/actions";
import { CopyLink } from "@/components/CopyLink";
import { GuideComments } from "@/components/GuideComments";
import { db, schema } from "@/db";
import { historyTime } from "@/lib/format";
import { describeSpot, GUIDE, guideShot } from "@/lib/guide";
import { GUIDE_LINK_DAYS, requireGuide } from "@/lib/guide-access";
import { FIRST_TIME, type PlaybookStep } from "@/lib/playbook";
import harvest from "@/assets/playbook/harvest.jpg";
import barn from "@/assets/playbook/barn.jpg";
import greens from "@/assets/playbook/greens.jpg";
import seedlings from "@/assets/playbook/seedlings.jpg";
import tomatoes from "@/assets/playbook/tomatoes.jpg";
import rows from "@/assets/playbook/rows.jpg";

export const metadata: Metadata = { title: { absolute: "Your farm playbook" }, description: "How the Abundant Harvest bookkeeping app works, page by page." };

const PHOTOS = { barn, greens, seedlings, tomatoes, rows };
const WIDTH = "mx-auto max-w-[1160px] px-4 sm:px-8";

function Step({ step, n }: { step: PlaybookStep; n: number }) {
  const src = guideShot(step.shot);
  return (
    <li data-spot={`step:${step.shot}`} className={`flex flex-col ${step.wide ? "sm:col-span-2 xl:col-span-3" : ""}`}>
      <div className="flex gap-3.5 pb-4">
        {step.extra ? null : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-leaf-700 font-display text-base font-semibold text-white">{n}</span>}
        <div className="pt-1">
          <h4 className="font-display text-lg leading-snug font-semibold text-leaf-900">{step.title}</h4>
          <p className="mt-1 max-w-[60ch] text-sm leading-relaxed text-stone-600">{step.text}</p>
        </div>
      </div>
      {/* Opens the picture full size. */}
      <a href={src} target="_blank" rel="noopener" className={`flex justify-center rounded-2xl bg-soil-100 ${step.wide ? "p-2 sm:p-6" : "mt-auto px-6 py-6"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          data-spot={`shot:${step.shot}`}
          src={src}
          alt={`Screen: ${step.title}`}
          loading="lazy"
          width={step.wide ? 1440 : 390}
          height={step.wide ? 900 : 760}
          className={`h-auto w-full border border-soil-300 ${step.wide ? "max-w-[1000px] rounded-lg" : "max-w-[270px] rounded-[26px]"}`}
        />
      </a>
    </li>
  );
}

/** The playbook web page: the whole Playbook on one page, where people can pin a comment to any spot. It holds sample data only. */
export default async function GuidePage() {
  const { user, link } = await requireGuide();
  const topics = GUIDE.flatMap((g) => g.topics);
  const { guideComments } = schema;
  const comments = await db.select().from(guideComments).where(isNull(guideComments.doneAt)).orderBy(guideComments.id);
  return (
    <main className="relative bg-surface pb-28">
      {user.owner ? null : (
        <div className={`flex flex-wrap items-center justify-between gap-3 py-3 ${WIDTH}`}>
          <p className="text-sm text-stone-700">
            {!link
              ? "Jonathan can’t open this page right now."
              : link.expiresAt
                ? `Jonathan has opened his link. It works until ${historyTime(link.expiresAt)}.`
                : `Jonathan’s link is ready. His ${GUIDE_LINK_DAYS} days start when he first opens it with his app login.`}{" "}
            He doesn’t see this line.
          </p>
          {link ? (
            <div className="flex flex-wrap items-center gap-2">
              <CopyLink path={`/guide/link/${link.token}`} />
              <form action={endGuideLink}><button className="btn-secondary btn-small">End it now</button></form>
            </div>
          ) : (
            <form action={createGuideLink}><button className="btn btn-small">Make a {GUIDE_LINK_DAYS}-day link</button></form>
          )}
        </div>
      )}
      <header data-spot="top" className="relative flex min-h-[60dvh] items-end bg-[#1e2a1f]">
        <Image src={harvest} alt="Baskets of fresh-picked vegetables" fill priority placeholder="blur" sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-[#1e2a1f]/90 via-[#1e2a1f]/45 to-[#1e2a1f]/5" />
        <div className={`relative w-full pb-10 text-white ${WIDTH}`}>
          <p className="text-base font-semibold">Abundant Harvest</p>
          <h1 className="mt-2 text-[38px]! text-white! sm:text-[56px]!">Your farm playbook</h1>
          <p className="mt-3 max-w-[52ch] text-base leading-relaxed text-leaf-50 sm:text-lg">
            How your new bookkeeping app works, page by page. Want something added or changed? Tap Comment, then tap the spot you mean.
          </p>
          <Link href="/guide/comments" className="btn-secondary mt-5 border-transparent!">See all comments</Link>
        </div>
      </header>

      <nav aria-label="Topics" className="sticky top-0 z-10 bg-leaf-700">
        <div className={`no-scrollbar flex gap-1 overflow-x-auto py-1.5 ${WIDTH}`}>
          {topics.map((t) => <a key={t.key} href={`#${t.key}`} className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 text-sm font-medium text-leaf-50 hover:bg-leaf-800">{t.title}</a>)}
        </div>
      </nav>

      <section data-spot="first" className={`py-10 lg:py-14 ${WIDTH}`}>
        <h2 className="text-2xl!">The first time, go in this order</h2>
        <ol className="mt-4 grid gap-x-8 gap-y-1 sm:grid-cols-2 lg:grid-cols-4">
          {FIRST_TIME.map((f, i) => (
            <li key={f.topic}>
              <a href={`#${f.topic}`} className="flex min-h-12 items-center gap-3 text-sm font-medium text-leaf-900 hover:underline">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-leaf-700 text-sm font-semibold text-white">{i + 1}</span>
                {f.text}
              </a>
            </li>
          ))}
        </ol>
      </section>

      {GUIDE.map((g) => (
        <section key={g.title}>
          <div data-spot={`group:${g.title}`} className="relative flex min-h-56 items-end bg-[#1e2a1f] sm:min-h-72">
            <Image src={PHOTOS[g.photo]} alt="" fill placeholder="blur" sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-linear-to-t from-[#1e2a1f]/90 via-[#1e2a1f]/40 to-[#1e2a1f]/5" />
            <div className={`relative w-full py-7 text-white ${WIDTH}`}>
              <h2 className="text-3xl! text-white!">{g.title}</h2>
              <p className="mt-1.5 text-base text-leaf-50">{g.note}</p>
            </div>
          </div>
          <div className={`divide-y divide-soil-200 ${WIDTH}`}>
            {g.topics.map((t) => (
              <article key={t.key} id={t.key} data-spot={`topic:${t.key}`} className="py-10 lg:py-14">
                <h3 className="text-[28px] leading-tight font-semibold tracking-[-0.025em]">{t.title}</h3>
                <p className="mt-3 max-w-[66ch] text-base leading-relaxed text-stone-600">{t.what}</p>
                <p className="mt-2 text-sm text-stone-600"><span className="font-semibold text-leaf-700">When:</span> {t.when}</p>
                <ol className="mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:gap-y-14 xl:grid-cols-3">
                  {t.steps.map((s, i) => <Step key={s.shot} step={s} n={i + 1} />)}
                </ol>
                <div data-spot={`tips:${t.key}`} className="mt-10 rounded-2xl bg-wheat-50 p-5 sm:p-7">
                  <h4 className="font-display text-lg font-semibold text-leaf-900">Good to know</h4>
                  <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-relaxed text-stone-700 marker:text-wheat-500">
                    {t.goodToKnow.map((x) => <li key={x} className="max-w-[70ch]">{x}</li>)}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}

      <p data-spot="end" className={`text-[13px] text-stone-500 ${WIDTH}`}>The names and numbers in these pictures are made-up samples.</p>
      <GuideComments
        comments={comments.map((c, i) => ({
          id: c.id, n: i + 1, spot: c.spot, x: c.x, y: c.y, body: c.body, by: c.userName, when: historyTime(c.createdAt), mine: c.userId === user.id,
          label: describeSpot(c.spot)?.label ?? "A part that has changed since",
        }))}
      />
    </main>
  );
}
