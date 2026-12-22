import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { findTopic, GROUPS, type PlaybookStep } from "@/lib/playbook";

type Props = { params: Promise<{ topic: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = findTopic((await params).topic);
  return { title: t ? `${t.title} playbook` : "Playbook" };
}

function Step({ step, n }: { step: PlaybookStep; n: number }) {
  const src = `/playbook-shots/${step.shot}.jpg`;
  return (
    <li className={`flex flex-col ${step.wide ? "sm:col-span-2 xl:col-span-3" : ""}`}>
      <div className="flex gap-3.5 pb-4">
        {step.extra ? null : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-leaf-700 font-display text-base font-semibold text-white">{n}</span>}
        <div className="pt-1">
          <h2 className="text-lg">{step.title}</h2>
          <p className="mt-1 max-w-[60ch] text-[15px] leading-relaxed text-stone-600">{step.text}</p>
        </div>
      </div>
      {/* Opens the picture full size. */}
      <a href={src} target="_blank" rel="noopener" className={`flex justify-center rounded-2xl bg-soil-100 ${step.wide ? "p-2 sm:p-6" : "mt-auto px-6 py-6"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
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

export default async function PlaybookTopicPage({ params }: Props) {
  const t = findTopic((await params).topic);
  if (!t) notFound();
  const order = GROUPS.flatMap((g) => [...g.topics]);
  const next = findTopic(order[order.findIndex((k) => k === t.key) + 1] ?? "");

  return (
    <div className="pb-4">
      <Link href="/playbook" className="-ml-1 mb-3 inline-flex min-h-9 items-center gap-1 text-sm font-medium text-stone-600 hover:text-leaf-900">
        <Icon name="back" className="h-3.5 w-3.5" />
        Playbook
      </Link>

      <header className="rounded-2xl bg-leaf-700 p-5 text-white sm:p-8 lg:grid lg:grid-cols-[1fr_auto] lg:items-end lg:gap-10">
        <div>
          <Icon name={t.icon} className="h-9 w-9 text-leaf-200" />
          <h1 className="mt-3 text-white!">{t.title}</h1>
          <p className="mt-3 max-w-[62ch] text-base leading-relaxed text-leaf-50">{t.what}</p>
          <p className="mt-3 text-[15px] text-leaf-200"><span className="font-semibold text-white">When:</span> {t.when}</p>
        </div>
        <Link href={t.open.href} className="btn-secondary mt-5 border-transparent! lg:mt-0">{t.open.label}</Link>
      </header>

      <ol className="mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:mt-12 lg:gap-y-14 xl:grid-cols-3">
        {t.steps.map((s, i) => <Step key={s.shot} step={s} n={i + 1} />)}
      </ol>

      <section className="mt-10 rounded-2xl bg-wheat-50 p-5 sm:p-8">
        <h2 className="text-xl">Good to know</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-stone-700 marker:text-wheat-500">
          {t.goodToKnow.map((g) => <li key={g} className="max-w-[70ch]">{g}</li>)}
        </ul>
      </section>

      <nav aria-label="More playbook topics" className="mt-6 flex flex-wrap gap-2">
        <Link href="/playbook" className="btn-secondary">All topics</Link>
        {next ? <Link href={`/playbook/${next.key}`} className="btn">Next: {next.title}<Icon name="chevron" className="h-4 w-4" /></Link> : null}
      </nav>
      <p className="mt-6 text-[13px] text-stone-500">The names and numbers in these pictures are made-up samples.</p>
    </div>
  );
}
