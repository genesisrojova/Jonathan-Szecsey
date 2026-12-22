"use client";

import { useEffect, useRef } from "react";

/** A sideways strip that brings its selected item into view, e.g. "Nov" on a narrow phone. */
export function ScrollToCurrent({ className, children }: { className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current;
    const on = box?.querySelector<HTMLElement>("[aria-current]");
    if (box && on) box.scrollLeft = on.offsetLeft - box.offsetLeft - (box.clientWidth - on.offsetWidth) / 2;
  }, [children]);
  return <div ref={ref} className={className}>{children}</div>;
}
