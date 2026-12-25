"use client";
import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { ask, type Msg as M } from "@/lib/assistant";
import { useWedding } from "@/lib/session";

const SUGGEST = ["ვინ არ უპასუხა ჯერ?", "რა დამრჩა გადასახდელი?", "რა უნდა გავაკეთო ამ თვეში?", "რამდენი ადამიანი მოდის?"];

function Text({ s }: { s: string }) {
  const parts = s.split(/(\/dashboard[\w/-]*)/g);
  return <>{parts.map((p, i) => p.startsWith("/dashboard") ? <Link key={i} href={p} className="text-rose-brand underline">{p}</Link> : p)}</>;
}

export default function Chat({ ai }: { ai: boolean }) {
  const [msgs, setMsgs] = useState<M[]>([]); const [q, setQ] = useState(""); const [busy, setBusy] = useState(false);
  const { w } = useWedding();
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);
  async function send(text: string) {
    if (!text.trim() || busy) return;
    const next = [...msgs, { role: "user" as const, content: text.trim() }];
    setMsgs(next); setQ(""); setBusy(true);
    const a = await ask(w, next);
    setMsgs([...next, { role: "assistant", content: a }]); setBusy(false);
  }
  return (
    <div className="card flex h-[70vh] flex-col p-0">
      {!ai && <p className="rounded-t-2xl bg-amber-50 px-4 py-2 text-xs text-amber-800">ANTHROPIC_API_KEY არ არის დამატებული (Supabase → Edge Functions → Secrets) — ასისტენტი მარტივ რეჟიმში მუშაობს (სტატისტიკა საკვანძო სიტყვებით).</p>}
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {msgs.length === 0 && <div className="flex flex-wrap gap-2">{SUGGEST.map((s) => <button key={s} onClick={() => send(s)} className="btn-ghost btn-sm">{s}</button>)}</div>}
        {msgs.map((m, i) => <div key={i} className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm ${m.role === "user" ? "ml-auto bg-rose-brand text-white" : "bg-stone-100"}`}>{m.role === "assistant" ? <Text s={m.content} /> : m.content}</div>)}
        {busy && <div className="w-16 rounded-2xl bg-stone-100 px-4 py-2 text-sm">…</div>}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(q); }} className="flex gap-2 border-t border-stone-200 p-3">
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="დაწერეთ კითხვა…" />
        <button className="btn" disabled={busy}>გაგზავნა</button>
      </form>
    </div>
  );
}
