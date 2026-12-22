"use client";

import { useRef, useState } from "react";

const MAX_SIDE = 2000;
const MAX_BYTES = 4 * 1024 * 1024;

/** Shrinks big phone photos in the browser so uploads stay small and fast. */
async function shrinkImage(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 600 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob: Blob | null = await new Promise((res) => canvas.toBlob(res, "image/jpeg", 0.82));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export function FileInput({ name, label, existingId }: { name: string; label: string; existingId?: number | null }) {
  const ref = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string>("");
  const [remove, setRemove] = useState(false);

  async function onChange() {
    const input = ref.current;
    const file = input?.files?.[0];
    if (!input || !file) return setStatus("");
    setStatus("Preparing…");
    const small = await shrinkImage(file);
    if (small !== file) {
      const dt = new DataTransfer();
      dt.items.add(small);
      input.files = dt.files;
    }
    if (small.size > MAX_BYTES) {
      setStatus("This file is over 4 MB. Take the photo again or shrink the PDF.");
      input.value = "";
      return;
    }
    setStatus(`Ready: ${small.name} (${Math.round(small.size / 1024)} KB)`);
  }

  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      {existingId ? (
        <div className="mb-2 flex flex-wrap items-center gap-3 text-sm">
          <a className="link" href={`/files/${existingId}`} target="_blank" rel="noopener">View current file</a>
          <label className="flex items-center gap-2 text-stone-600">
            <input type="checkbox" name={`${name}__remove`} value="1" checked={remove} onChange={(e) => setRemove(e.target.checked)} />
            Remove it
          </label>
        </div>
      ) : null}
      <input
        ref={ref}
        id={name}
        name={name}
        type="file"
        accept="image/*,application/pdf"
        onChange={onChange}
        className="block w-full cursor-pointer rounded-xl border border-dashed border-soil-300 bg-soil-50 p-3 text-sm text-stone-600 file:mr-3 file:min-h-10 file:cursor-pointer file:rounded-lg file:border-0 file:bg-leaf-700 file:px-4 file:font-medium file:text-white hover:border-stone-400"
      />
      <p className="hint">{status || "On a phone you can take a photo straight from the camera. Photos or PDFs, up to 4 MB."}</p>
    </div>
  );
}
