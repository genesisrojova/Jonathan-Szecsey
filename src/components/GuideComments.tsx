"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { addGuideComment, deleteGuideComment, setGuideCommentDone, type FormState } from "@/app/actions";
import { Icon } from "./Icon";
import { Sheet } from "./Sheet";

type Spot = { spot: string; x: number; y: number };
export type PinnedComment = { id: number; n: number; spot: string | null; x: number | null; y: number | null; body: string; by: string; when: string; mine: boolean; label: string };

/** Keeps a pin on its spot when the page changes size or a picture loads. */
function usePlace(at: Spot | null) {
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);
  const { spot, x, y } = at ?? {};
  useEffect(() => {
    if (spot === undefined || x === undefined || y === undefined) return;
    const el = document.querySelector(`[data-spot="${CSS.escape(spot)}"]`);
    const main = el?.closest("main");
    if (!el || !main) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const m = main.getBoundingClientRect();
      setPlace({ left: Math.min(r.left - m.left + r.width * x, m.width - 46), top: r.top - m.top + r.height * y });
    };
    const watch = new ResizeObserver(measure);
    watch.observe(main);
    watch.observe(el);
    return () => watch.disconnect();
  }, [spot, x, y]);
  return at ? place : null;
}

function Pin({ at, label, onClick, children }: { at: Spot; label: string; onClick?: () => void; children: React.ReactNode }) {
  const place = usePlace(at);
  if (!place) return null;
  return (
    <button
      type="button"
      data-comment-ui
      aria-label={label}
      onClick={onClick}
      style={place}
      // The point at the bottom left sits on the spot.
      className="no-print absolute z-[5] grid h-11 w-11 -translate-y-full place-items-center rounded-full rounded-bl-none border-2 border-white bg-[#e8a33d] font-display text-base font-semibold text-[#1e2a1f] shadow-lg hover:bg-[#f0b354]"
    >
      {children}
    </button>
  );
}

/** The Comment button on the playbook web page, and the pins people have left. Tap Comment, tap any spot, write. */
export function GuideComments({ comments }: { comments: PinnedComment[] }) {
  const writing = useRef<HTMLDialogElement>(null);
  const reading = useRef<HTMLDialogElement>(null);
  const [picking, setPicking] = useState(false);
  const [draft, setDraft] = useState<Spot | null>(null);
  const [body, setBody] = useState("");
  const [saved, setSaved] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const [state, send, pending] = useActionState<FormState, FormData>(async (prev, form) => {
    const next = await addGuideComment(prev, form);
    if (next?.ok) {
      setBody("");
      setDraft(null);
      setSaved(true);
      writing.current?.close();
    }
    return next;
  }, undefined);
  const shown = comments.find((c) => c.id === openId);

  function write(at: Spot | null) {
    setPicking(false);
    setDraft(at);
    writing.current?.showModal();
  }

  useEffect(() => {
    if (!picking) return;
    const pick = (e: MouseEvent) => {
      const target = e.target as Element;
      if (target.closest("[data-comment-ui]")) return;
      const el = target.closest<HTMLElement>("[data-spot]");
      if (!el) return;
      // A tap on a picture or link leaves a comment now instead of opening it.
      e.preventDefault();
      e.stopPropagation();
      const r = el.getBoundingClientRect();
      write({ spot: el.dataset.spot!, x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
    };
    const stop = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPicking(false);
    };
    document.documentElement.classList.add("guide-picking");
    document.addEventListener("click", pick, true);
    document.addEventListener("keydown", stop);
    return () => {
      document.documentElement.classList.remove("guide-picking");
      document.removeEventListener("click", pick, true);
      document.removeEventListener("keydown", stop);
    };
  }, [picking]);

  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), 4000);
    return () => clearTimeout(t);
  }, [saved]);

  // "See it on the page" in the list of comments links to /guide?comment=12.
  useEffect(() => {
    const c = comments.find((x) => String(x.id) === new URLSearchParams(location.search).get("comment"));
    if (!c?.spot) return;
    history.replaceState(null, "", "/guide");
    document.querySelector(`[data-spot="${CSS.escape(c.spot)}"]`)?.scrollIntoView({ block: "center" });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpenId(c.id);
    reading.current?.showModal();
  }, [comments]);

  return (
    <>
      {comments.map((c) =>
        c.spot && c.x !== null && c.y !== null ? (
          <Pin
            key={c.id}
            at={{ spot: c.spot, x: c.x, y: c.y }}
            label={`Comment ${c.n} by ${c.by}`}
            onClick={() => {
              setPicking(false);
              setOpenId(c.id);
              reading.current?.showModal();
            }}
          >
            {c.n}
          </Pin>
        ) : null,
      )}
      {draft ? <Pin at={draft} label="Your new comment" onClick={() => write(draft)}><Icon name="comment" className="h-5 w-5" /></Pin> : null}

      <div data-comment-ui className="no-print pointer-events-none fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-20 flex flex-col items-end gap-3 *:pointer-events-auto sm:inset-x-8 sm:bottom-8">
        {picking ? (
          <div className="w-full rounded-2xl border-2 border-white bg-leaf-700 p-4 text-white shadow-lg sm:w-96">
            <p role="status" className="text-base font-semibold">Tap the spot you want to comment on</p>
            <p className="mt-1 text-sm">Any picture, step or heading. You can scroll first.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => write(null)} className="btn-secondary border-transparent!">Comment on the whole page</button>
              <button type="button" onClick={() => setPicking(false)} className="btn border border-white/50">Cancel</button>
            </div>
          </div>
        ) : (
          <>
            {saved ? <p role="status" className="rounded-xl border border-soil-200 bg-surface px-4 py-3 text-sm font-medium text-leaf-900 shadow-lg">Your comment is saved. Thank you!</p> : null}
            <button
              type="button"
              onClick={() => {
                setSaved(false);
                setPicking(true);
              }}
              className="inline-flex min-h-14 items-center gap-2.5 rounded-full border-2 border-white bg-leaf-700 px-5 text-base font-semibold text-white shadow-lg hover:bg-leaf-800"
            >
              <Icon name="comment" className="h-7 w-7" />
              Comment
            </button>
          </>
        )}
      </div>

      <Sheet ref={writing} title="Leave a comment" className="guide-comment rounded-t-3xl sm:rounded-3xl">
        {/* onSubmit rather than action: React clears an action's form, and a comment that fails to send must stay. */}
        <form
          data-comment-ui
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            startTransition(() => send(form));
          }}
          className="space-y-4 px-3"
        >
          <input type="hidden" name="spot" value={draft?.spot ?? ""} />
          <input type="hidden" name="x" value={draft?.x ?? ""} />
          <input type="hidden" name="y" value={draft?.y ?? ""} />
          <div>
            <label className="label" htmlFor="gc-body">What would you like to add or change{draft ? " here" : ""}?</label>
            <textarea id="gc-body" name="body" required maxLength={2000} rows={5} className="input" value={body} onChange={(e) => setBody(e.target.value)} />
          </div>
          {state?.error ? <p className="text-sm text-clay-700" role="alert">{state.error}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save comment"}</button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setBody("");
                setDraft(null);
                writing.current?.close();
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      </Sheet>

      <Sheet ref={reading} title={shown ? `Comment ${shown.n}` : "Comment"} className="guide-comment rounded-t-3xl sm:rounded-3xl">
        {shown ? (
          <div data-comment-ui className="px-3">
            <p className="text-[13px] text-stone-500">{shown.by}, {shown.when}</p>
            <p className="text-[13px] text-stone-500">{shown.label}</p>
            <p className="mt-3 text-base break-words whitespace-pre-wrap text-stone-900">{shown.body}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <form action={setGuideCommentDone} onSubmit={() => reading.current?.close()}>
                <input type="hidden" name="id" value={shown.id} />
                <input type="hidden" name="done" value="1" />
                <button className="btn-secondary">Mark done</button>
              </form>
              {shown.mine ? (
                <form action={deleteGuideComment} onSubmit={() => reading.current?.close()}>
                  <input type="hidden" name="id" value={shown.id} />
                  <button className="btn-secondary text-clay-700!">Delete</button>
                </form>
              ) : null}
            </div>
          </div>
        ) : null}
      </Sheet>
    </>
  );
}
