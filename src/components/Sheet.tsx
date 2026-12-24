"use client";

import { Icon } from "./Icon";

/** A panel that slides up. It closes on a link tap, a tap or swipe outside it, the close button, or Escape. */
export function Sheet({ ref, title, className, children }: { ref: React.RefObject<HTMLDialogElement | null>; title: string; className: string; children: React.ReactNode }) {
  const close = () => ref.current?.close();
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={`sheet no-print bg-surface p-0 ${className}`}
      onClick={(e) => {
        if (e.target === ref.current || (e.target as HTMLElement).closest("a")) close();
      }}
      onTouchMove={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="px-4 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div className="mb-3 flex items-center justify-between pl-3">
          <h2>{title}</h2>
          <button type="button" onClick={close} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full bg-soil-50 text-stone-700">
            <Icon name="close" className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
