"use client";

import { useState } from "react";

/** Copies a link to this site. If the browser won't copy, the link shows so it can be copied by hand. */
export function CopyLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  const [shown, setShown] = useState("");
  return (
    <>
      <button
        type="button"
        className="btn btn-small"
        onClick={() => {
          const link = location.origin + path;
          navigator.clipboard.writeText(link).then(() => setCopied(true), () => setShown(link));
        }}
      >
        {copied ? "Link copied" : "Copy his link"}
      </button>
      {shown ? <input readOnly aria-label="Jonathan’s link" value={shown} onFocus={(e) => e.target.select()} className="input w-full sm:w-72" /> : null}
    </>
  );
}
