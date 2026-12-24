"use client";

import { startTransition, useActionState, useCallback, useEffect, useRef, useState } from "react";
import { addGuideComment, deleteGuideComment, setGuideCommentDone, type FormState } from "@/app/actions";
import { Icon } from "./Icon";

type Spot = { spot: string; x: number; y: number };
export type PinnedComment = { id: number; n: number; spot: string | null; x: number | null; y: number | null; body: string; by: string; when: string; mine: boolean; label: string };

/** Where a spot is on the page now, also after the page changes size or a picture loads. */
function usePlace(at: Spot | null) {
  const [place, setPlace] = useState<{ left: number; top: number; width: number } | null>(null);
  const { spot, x, y } = at ?? {};
  useEffect(() => {
    if (spot === undefined || x === undefined || y === undefined) return;
    const el = document.querySelector(`[data-spot="${CSS.escape(spot)}"]`);
    const main = el?.closest("main");
    if (!el || !main) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const m = main.getBoundingClientRect();
      setPlace({ left: r.left - m.left + r.width * x, top: r.top - m.top + r.height * y, width: m.width });
    };
    const watch = new ResizeObserver(measure);
    watch.observe(main);
    watch.observe(el);
    return () => watch.disconnect();
  }, [spot, x, y]);
  return at ? place : null;
}

function Pin({ at, label, onClick, children }: { at: Spot; label: string; onClick: () => void; children: React.ReactNode }) {
  const place = usePlace(at);
  if (!place) return null;
  return (
    <button
      type="button"
      data-comment-ui
      aria-label={label}
      onClick={onClick}
      style={{ left: Math.min(place.left, place.width - 46), top: place.top }}
      // The point at the bottom left sits on the spot.
      className="no-print absolute z-[5] grid h-11 w-11 -translate-y-full place-items-center rounded-full rounded-bl-none border-2 border-white bg-[#e8a33d] font-display text-base font-semibold text-[#1e2a1f] shadow-lg hover:bg-[#f0b354]"
    >
      {children}
    </button>
  );
}

const EDGE = 16;
const PIN = 52;

/** The comment box. It opens right at the spot: under it, or over the pin when the spot is low on the screen. */
function Box({ at, title, onLeave, onClose, children }: { at: Spot; title: string; onLeave: () => void; onClose: () => void; children: React.ReactNode }) {
  const place = usePlace(at);
  const box = useRef<HTMLDivElement>(null);
  const ready = !!place;
  const [above, setAbove] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!ready || !el) return;
    const spotY = parseFloat(el.dataset.top!) + el.closest("main")!.getBoundingClientRect().top;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAbove(spotY + 12 + el.offsetHeight > innerHeight && spotY - PIN - el.offsetHeight > 64);
    (el.querySelector<HTMLElement>("textarea") ?? el).focus({ preventScroll: true });
    requestAnimationFrame(() => el.scrollIntoView({ block: "nearest" }));
  }, [ready, at.spot, at.x, at.y]);

  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!(e.target as Element).closest("[data-comment-ui]")) onLeave();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [onLeave, onClose]);

  if (!place) return null;
  const width = Math.min(368, place.width - EDGE * 2);
  return (
    <div
      ref={box}
      data-comment-ui
      data-top={place.top}
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      style={{ width, left: Math.max(EDGE, Math.min(place.left, place.width - width - EDGE)), top: above ? place.top - PIN : place.top + 12 }}
      className={`no-print absolute z-[15] scroll-mt-20 scroll-mb-4 rounded-2xl border border-soil-300 bg-surface p-4 shadow-2xl outline-none ${above ? "-translate-y-full" : ""}`}
    >
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2>{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="-mt-1 -mr-1 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-soil-50 text-stone-700">
          <Icon name="close" className="h-5 w-5" />
        </button>
      </div>
      {children}
    </div>
  );
}

/** The Comment button on the playbook web page, and the pins people have left. Tap Comment, tap any spot, write. */
export function GuideComments({ comments }: { comments: PinnedComment[] }) {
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
    }
    return next;
  }, undefined);
  const shown = comments.find((c) => c.id === openId);

  const stopReading = useCallback(() => setOpenId(null), []);
  const stopWriting = useCallback(() => {
    setBody("");
    setDraft(null);
  }, []);
  // A stray tap beside the box must not lose what was typed.
  const leaveWriting = useCallback(() => {
    if (!body.trim()) stopWriting();
  }, [body, stopWriting]);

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
      setPicking(false);
      setDraft({ spot: el.dataset.spot!, x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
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
              if (body.trim()) return;
              stopWriting();
              setPicking(false);
              setOpenId(c.id);
            }}
          >
            {c.n}
          </Pin>
        ) : null,
      )}
      {draft ? <Pin at={draft} label="Your new comment" onClick={() => document.getElementById("gc-body")?.focus()}><Icon name="comment" className="h-5 w-5" /></Pin> : null}

      <div data-comment-ui className="no-print pointer-events-none fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-20 flex flex-col items-end gap-3 *:pointer-events-auto sm:inset-x-8 sm:bottom-8">
        {saved ? <p role="status" className="rounded-xl border border-soil-200 bg-surface px-4 py-3 text-sm font-medium text-leaf-900 shadow-lg">Your comment is saved. Thank you!</p> : null}
        {/* While picking, the same button says what to do next, and tapping it again stops. */}
        <button
          type="button"
          aria-pressed={picking}
          title={picking ? "Stop commenting" : undefined}
          onClick={() => {
            setSaved(false);
            setPicking(!picking);
          }}
          className={`min-h-14 items-center gap-2.5 rounded-full border-2 border-white px-5 text-base font-semibold shadow-lg ${draft || shown ? "hidden" : "inline-flex"} ${picking ? "bg-[#e8a33d] text-[#1e2a1f] hover:bg-[#f0b354]" : "bg-leaf-700 text-white hover:bg-leaf-800"}`}
        >
          <Icon name={picking ? "close" : "comment"} className={picking ? "h-5 w-5" : "h-7 w-7"} />
          {picking ? "Tap any spot" : "Comment"}
        </button>
      </div>

      {draft ? (
        <Box at={draft} title="Leave a comment" onLeave={leaveWriting} onClose={stopWriting}>
          {/* onSubmit rather than action: React clears an action's form, and a comment that fails to send must stay. */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              startTransition(() => send(form));
            }}
            className="space-y-3"
          >
            <input type="hidden" name="spot" value={draft.spot} />
            <input type="hidden" name="x" value={draft.x} />
            <input type="hidden" name="y" value={draft.y} />
            <div>
              <label className="label" htmlFor="gc-body">What would you like to add or change here?</label>
              <textarea id="gc-body" name="body" required maxLength={2000} rows={4} className="input" value={body} onChange={(e) => setBody(e.target.value)} />
            </div>
            {state?.error ? <p className="text-sm text-clay-700" role="alert">{state.error}</p> : null}
            <button className="btn w-full" disabled={pending}>{pending ? "Saving…" : "Save comment"}</button>
          </form>
        </Box>
      ) : null}

      {shown?.spot && shown.x !== null && shown.y !== null ? (
        <Box key={shown.id} at={{ spot: shown.spot, x: shown.x, y: shown.y }} title={`Comment ${shown.n}`} onLeave={stopReading} onClose={stopReading}>
          <p className="text-[13px] text-stone-500">{shown.by}, {shown.when}</p>
          <p className="text-[13px] text-stone-500">{shown.label}</p>
          <p className="mt-3 text-base break-words whitespace-pre-wrap text-stone-900">{shown.body}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <form action={setGuideCommentDone}>
              <input type="hidden" name="id" value={shown.id} />
              <input type="hidden" name="done" value="1" />
              <button className="btn-secondary">Mark done</button>
            </form>
            {shown.mine ? (
              <form action={deleteGuideComment}>
                <input type="hidden" name="id" value={shown.id} />
                <button className="btn-secondary text-clay-700!">Delete</button>
              </form>
            ) : null}
          </div>
        </Box>
      ) : null}
    </>
  );
}
