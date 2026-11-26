"use client";
import { useActionState } from "react";
import { unlockInvitation } from "@/app/actions/public";

export default function PasswordGate({ slug, names }: { slug: string; names: string }) {
  const [s, a, p] = useActionState(unlockInvitation, undefined);
  return (
    <div className="grid min-h-screen place-items-center bg-[#faf6f0] p-6">
      <form action={a} className="w-full max-w-xs space-y-3 text-center">
        <p className="font-serif text-2xl">{names}</p>
        <p className="text-sm text-stone-600">მოსაწვევი დაცულია პაროლით</p>
        <input type="hidden" name="slug" value={slug} />
        <input name="password" type="password" className="input text-center" autoFocus />
        {s?.error && <p className="text-sm text-red-600">{s.error}</p>}
        <button className="btn w-full" disabled={p}>გახსნა</button>
      </form>
    </div>
  );
}
