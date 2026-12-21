"use client";

import { useState } from "react";

type Attachment = { url: string; fileName: string; type: string };

export function mailtoLink(to: string | null | undefined, subject: string, body: string) {
  return `mailto:${encodeURIComponent(to ?? "")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Sends files from the app by email without an email service:
 * - Phones (and browsers that can share files): opens the share sheet with the files attached. Pick Mail or Gmail.
 * - Computers: downloads the files and opens a new email draft, ready for the files to be attached.
 */
export function EmailFiles({
  label,
  to,
  subject,
  body,
  attachments,
  secondary,
}: {
  label: string;
  to?: string | null;
  subject: string;
  body: string;
  attachments: Attachment[];
  secondary?: boolean;
}) {
  const [files, setFiles] = useState<File[] | null>(null);
  const [status, setStatus] = useState<"idle" | "preparing" | "ready" | "done" | "error">("idle");
  const [note, setNote] = useState("");

  async function prepare() {
    setStatus("preparing");
    setNote("");
    try {
      const got = await Promise.all(
        attachments.map(async (a) => {
          const res = await fetch(a.url, { credentials: "same-origin" });
          if (!res.ok) throw new Error(`Couldn't get ${a.fileName}`);
          return new File([await res.blob()], a.fileName, { type: a.type });
        }),
      );
      const canShare = typeof navigator !== "undefined" && !!navigator.canShare && navigator.canShare({ files: got });
      if (canShare) {
        // Sharing has to start from a tap, so ask for one more tap now that the files are ready.
        setFiles(got);
        setStatus("ready");
        return;
      }
      for (const f of got) {
        const href = URL.createObjectURL(f);
        const a = document.createElement("a");
        a.href = href;
        a.download = f.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(href), 60_000);
      }
      window.location.href = mailtoLink(to, subject, body);
      setStatus("done");
      setNote(`Downloaded ${got.map((f) => f.name).join(" and ")}. Attach ${got.length > 1 ? "them" : "it"} to the email that just opened (they're in your Downloads folder).`);
    } catch (e) {
      setStatus("error");
      setNote((e as Error).message || "Something went wrong. Try again.");
    }
  }

  async function share() {
    if (!files) return;
    try {
      await navigator.share({ files, title: subject, text: body });
      setStatus("done");
      setNote("Sent to the share sheet.");
    } catch (e) {
      if ((e as Error).name === "AbortError") {
        setStatus("ready");
        return;
      }
      setStatus("error");
      setNote("Sharing didn't work on this device. Try again on a computer.");
    }
  }

  const cls = secondary ? "btn-secondary" : "btn";
  return (
    <div className="space-y-1">
      {status === "ready" ? (
        <button type="button" onClick={share} className={cls}>
          Open email / share
        </button>
      ) : (
        <button type="button" onClick={prepare} disabled={status === "preparing"} className={cls}>
          {status === "preparing" ? "Getting files…" : label}
        </button>
      )}
      {status === "ready" ? (
        <p className="hint">Files ready. Tap again, pick Mail or Gmail{to ? `, and send to ${to}` : ""}.</p>
      ) : note ? (
        <p className={`hint ${status === "error" ? "text-clay-700" : ""}`}>{note}</p>
      ) : to ? (
        <p className="hint">Goes to {to}</p>
      ) : null}
    </div>
  );
}
