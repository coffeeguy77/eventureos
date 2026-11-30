"use client";

import { Printer } from "lucide-react";

/** Print the page or save it as a PDF from the browser's print dialog. */
export function PrintButton({ label = "Print or save a copy" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex h-11 items-center gap-2 rounded-xl px-4 text-[0.9375rem] font-medium text-ink ring-1 ring-inset ring-line-strong hover:bg-zinc-50">
      <Printer className="h-4 w-4" />{label}
    </button>
  );
}
