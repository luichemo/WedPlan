"use client";
import { useActionState } from "react";
import { refresh } from "@/lib/data";

export default function PasswordGate({ names, unlock }: { names: string; unlock: (password: string) => Promise<boolean> }) {
  const [error, action, pending] = useActionState(async (_: string, f: FormData) => {
    try {
      if (!await unlock(String(f.get("password") || ""))) return "პაროლი არასწორია";
      await refresh();
      return "";
    } catch (e) { return (e as Error).message; }
  }, "");
  return (
    <div className="grid min-h-screen place-items-center bg-[#faf6f0] p-6">
      <form action={action} className="w-full max-w-xs space-y-3 text-center">
        <p className="font-serif text-2xl">{names}</p>
        <p className="text-sm text-stone-600">მოსაწვევი დაცულია პაროლით</p>
        <input name="password" type="password" className="input text-center" autoFocus />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="btn w-full" disabled={pending}>გახსნა</button>
      </form>
    </div>
  );
}
