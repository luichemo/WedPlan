"use client";
import { refresh } from "@/lib/data";

export default function Loading({ error }: { error?: string }) {
  return (
    <div className="grid min-h-[50vh] place-items-center p-6 text-center">
      {error ? <div><p className="text-stone-600">{error}</p><button className="btn-ghost mt-4" onClick={() => refresh()}>ხელახლა ცდა</button></div>
        : <p className="text-sm text-stone-400">იტვირთება…</p>}
    </div>
  );
}
