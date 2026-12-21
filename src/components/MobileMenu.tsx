"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * The phone menu. It closes by itself when a page is picked, when the page is
 * scrolled or swiped, or when you tap anywhere outside it.
 */
export function MobileMenu({ summary, children }: { summary: React.ReactNode; children: React.ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const path = usePathname();

  // A new page was opened from the menu.
  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [path]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let startY = 0;
    const close = () => {
      if (el.open) el.open = false;
    };
    const onToggle = () => {
      startY = window.scrollY;
    };
    const onScroll = () => {
      if (el.open && Math.abs(window.scrollY - startY) > 8) close();
    };
    const outside = (e: Event) => {
      if (el.open && !el.contains(e.target as Node)) close();
    };
    el.addEventListener("toggle", onToggle);
    window.addEventListener("scroll", onScroll, { passive: true });
    // Swipes or taps outside the menu also close it, even when the page is too short to scroll.
    document.addEventListener("touchmove", outside, { passive: true });
    document.addEventListener("pointerdown", outside);
    return () => {
      el.removeEventListener("toggle", onToggle);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("touchmove", outside);
      document.removeEventListener("pointerdown", outside);
    };
  }, []);

  return (
    <details ref={ref} className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
        {summary}
      </summary>
      {/* Tapping a link closes the menu right away, even if it's the page already open. */}
      <div onClick={(e) => { if ((e.target as HTMLElement).closest("a") && ref.current) ref.current.open = false; }}>{children}</div>
    </details>
  );
}
