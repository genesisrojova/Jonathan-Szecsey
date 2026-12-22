import Image from "next/image";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { FIRST_TIME, findTopic, GROUPS, HABITS } from "@/lib/playbook";
import harvest from "@/assets/playbook/harvest.jpg";
import barn from "@/assets/playbook/barn.jpg";
import greens from "@/assets/playbook/greens.jpg";
import seedlings from "@/assets/playbook/seedlings.jpg";
import tomatoes from "@/assets/playbook/tomatoes.jpg";
import rows from "@/assets/playbook/rows.jpg";

export const metadata = { title: "Playbook" };

const PHOTOS = { barn, greens, seedlings, tomatoes, rows };

export default function PlaybookPage() {
  return (
    <div className="space-y-10 lg:space-y-16">
      <header className="relative -mx-4 -mt-6 flex min-h-72 items-end overflow-hidden bg-leaf-900 sm:-mx-8 lg:mx-0 lg:mt-0 lg:min-h-96 lg:rounded-2xl">
        <Image src={harvest} alt="Baskets of fresh-picked vegetables" fill priority placeholder="blur" sizes="(min-width: 1024px) 1080px, 100vw" className="object-cover" />
        {/* Darkens the photo behind the words. */}
        <div className="absolute inset-0 bg-linear-to-t from-leaf-900/90 via-leaf-900/45 to-leaf-900/5" />
        <div className="relative p-5 pb-7 text-white sm:px-8 lg:p-10">
          <h1 className="text-white! lg:text-[52px]!">Your farm playbook</h1>
          <p className="mt-3 max-w-[48ch] text-base leading-relaxed text-leaf-50 lg:text-lg">
            How to use every page, step by step, with a picture of each screen. Pick what you&apos;re doing today.
          </p>
        </div>
      </header>

      <section>
        <h2 className="text-[22px] lg:text-[28px]">Three habits keep the books right</h2>
        <dl className="mt-4 grid gap-px overflow-hidden rounded-2xl bg-white/20 sm:grid-cols-3">
          {HABITS.map((h) => (
            <div key={h.when} className="bg-leaf-700 p-5 text-white lg:p-7">
              <dt className="font-display text-xl font-semibold tracking-[-0.02em]">{h.when}</dt>
              <dd className="mt-1.5 text-[15px] leading-relaxed text-leaf-100">{h.what}</dd>
            </div>
          ))}
        </dl>
      </section>

      {GROUPS.map((g) => (
        <section key={g.title} className="grid gap-4 lg:grid-cols-[320px_1fr] lg:gap-10">
          <div className="relative h-40 overflow-hidden rounded-2xl sm:h-52 lg:h-full lg:min-h-60">
            <Image src={PHOTOS[g.photo]} alt="" fill placeholder="blur" sizes="(min-width: 1024px) 320px, 100vw" className="object-cover" />
          </div>
          <div>
            <h2 className="text-[22px] lg:text-[28px]">{g.title}</h2>
            <p className="mt-1 text-[15px] text-stone-600">{g.note}</p>
            <ul className="mt-3 divide-y divide-soil-200 border-y border-soil-200">
              {g.topics.map((key) => {
                const t = findTopic(key)!;
                return (
                  <li key={key}>
                    <Link href={`/playbook/${key}`} className="group flex min-h-[76px] items-center gap-4 py-3">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-leaf-50 text-leaf-700 transition-colors group-hover:bg-leaf-100">
                        <Icon name={t.icon} className="h-6 w-6" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[17px] font-semibold text-leaf-900">{t.title}</span>
                        <span className="block text-sm leading-snug text-stone-600">{t.short}</span>
                      </span>
                      <Icon name="chevron" className="h-5 w-5 shrink-0 text-stone-400 group-hover:text-leaf-700" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ))}

      <section className="rounded-2xl bg-soil-50 p-5 sm:p-8">
        <h2 className="text-[22px]">New here? Go in this order</h2>
        <ol className="mt-4 grid gap-x-8 gap-y-1 sm:grid-cols-2 lg:grid-cols-4">
          {FIRST_TIME.map((f, i) => (
            <li key={f.topic}>
              <Link href={`/playbook/${f.topic}`} className="flex min-h-12 items-center gap-3 text-[15px] font-medium text-leaf-900 hover:underline">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-leaf-700 text-sm font-semibold text-white">{i + 1}</span>
                {f.text}
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
