import { desc } from "drizzle-orm";
import Link from "next/link";
import { deleteGuideComment, setGuideCommentDone } from "@/app/actions";
import { Icon } from "@/components/Icon";
import { db, schema } from "@/db";
import { historyTime } from "@/lib/format";
import { describeSpot } from "@/lib/guide";
import { requireGuide } from "@/lib/guide-access";

export const metadata = { title: "Comments on the playbook" };

/** Every comment pinned to the playbook web page, newest first. */
export default async function GuideCommentsPage() {
  const { user } = await requireGuide();
  const comments = await db.select().from(schema.guideComments).orderBy(desc(schema.guideComments.id));
  const open = comments.filter((c) => !c.doneAt).length;
  return (
    <main className="mx-auto min-h-dvh max-w-2xl bg-surface px-4 py-8 sm:px-8 lg:my-8 lg:min-h-0 lg:rounded-2xl">
      <Link href="/guide" className="-ml-1 mb-3 inline-flex min-h-9 items-center gap-1 text-sm font-medium text-stone-600 hover:text-leaf-900">
        <Icon name="back" className="h-3.5 w-3.5" />
        Playbook page
      </Link>
      <h1>Comments</h1>
      <p className="mt-1 text-sm text-stone-600">{comments.length ? `${open} to look at, ${comments.length - open} done` : "Nothing yet. Comments left on the playbook page show here."}</p>
      <ul className="mt-5 divide-y divide-soil-200 border-y border-soil-200 empty:hidden">
        {comments.map((c) => {
          const spot = describeSpot(c.spot);
          return (
            <li key={c.id} className="flex gap-4 py-5">
              <div className="min-w-0 flex-1">
                <p className="text-[13px] text-stone-500">{c.userName}, {historyTime(c.createdAt)}</p>
                <p className="text-[13px] text-stone-500">{spot?.label ?? "A part that has changed since"}</p>
                <p className="mt-2 text-base break-words whitespace-pre-wrap text-stone-900">{c.body}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {c.doneAt ? <span className="pill pill-green">Done</span> : null}
                  {spot && c.spot && !c.doneAt ? <Link href={`/guide?comment=${c.id}`} className="btn-secondary btn-small">See it on the page</Link> : null}
                  <form action={setGuideCommentDone}>
                    <input type="hidden" name="id" value={c.id} />
                    {c.doneAt ? null : <input type="hidden" name="done" value="1" />}
                    <button className="btn-secondary btn-small">{c.doneAt ? "Undo" : "Mark done"}</button>
                  </form>
                  {c.userId === user.id ? (
                    <form action={deleteGuideComment}>
                      <input type="hidden" name="id" value={c.id} />
                      <button className="btn-secondary btn-small text-clay-700!">Delete</button>
                    </form>
                  ) : null}
                </div>
              </div>
              {spot?.shot ? (
                <div className={`relative shrink-0 self-start ${spot.wide ? "w-36 sm:w-52" : "w-24 sm:w-28"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={spot.shot} alt="" loading="lazy" className="h-auto w-full rounded-lg border border-soil-300" />
                  <span style={{ left: `${(c.x ?? 0) * 100}%`, top: `${(c.y ?? 0) * 100}%` }} className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#e8a33d] shadow" />
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
