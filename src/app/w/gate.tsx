"use client";
import { useActionState } from "react";
import { Cloth, Medallion, Paper } from "@/components/Print";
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
    <Cloth className="grid min-h-svh place-items-center p-6">
      <Medallion className="absolute left-1/2 top-1/2 -z-10 w-[max(760px,110vmin)] -translate-x-1/2 -translate-y-1/2" />
      <Paper className="paper w-full max-w-[340px] px-4 py-8" width={30}>
        <form action={action} className="space-y-4 text-center">
          <p className="font-serif text-[28px] leading-9 text-print">{names}</p>
          <label className="block text-sm text-soft" htmlFor="password">მოსაწვევი დაცულია პაროლით</label>
          <input id="password" name="password" type="password" className="input text-center" autoFocus />
          {error && <p role="alert" className="text-sm text-bad">{error}</p>}
          <button className="btn w-full" disabled={pending}>გახსნა</button>
        </form>
      </Paper>
    </Cloth>
  );
}
