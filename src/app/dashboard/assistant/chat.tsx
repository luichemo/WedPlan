"use client";
import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ask, type Msg as M } from "@/lib/assistant";
import { useWedding } from "@/lib/session";

const SUGGEST = ["ვინ არ უპასუხა ჯერ?", "რა დამრჩა გადასახდელი?", "რა უნდა გავაკეთო ამ თვეში?", "რამდენი ადამიანი მოდის?"];

function Text({ s }: { s: string }) {
  const parts = s.split(/(\/dashboard[\w/-]*)/g);
  return <>{parts.map((p, i) => p.startsWith("/dashboard") ? <Link key={i} href={p} className="link">{p}</Link> : p)}</>;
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
    <section className="card flex h-[calc(100svh-272px)] min-h-[420px] flex-col overflow-hidden p-0 md:h-[calc(100svh-168px)]">
      {!ai && <p className="border-b border-line bg-raised px-5 py-2.5 text-[13px] leading-5 text-soft">ასისტენტი მარტივ რეჟიმში მუშაობს და სტატისტიკას საკვანძო სიტყვებით პასუხობს. სრული რეჟიმისთვის დაამატეთ <code>ANTHROPIC_API_KEY</code> Supabase-ში: Edge Functions → Secrets.</p>}
      <div className="flex-1 overflow-y-auto p-5">
        <div className="mx-auto flex min-h-full max-w-3xl flex-col gap-4">
          {msgs.length === 0 && (
            <div className="my-auto"><h2 className="h2">რით დავიწყოთ</h2>
              <ul className="mt-3 divide-y divide-line border-y border-line">{SUGGEST.map((s) => <li key={s}><button onClick={() => send(s)} className="group flex h-12 w-full items-center justify-between text-left text-sm text-soft transition-colors hover:text-ink">{s}<ArrowRight size={16} strokeWidth={1.5} className="text-faint" /></button></li>)}</ul></div>
          )}
          {msgs.map((m, i) => <div key={i} data-role={m.role} className={`whitespace-pre-wrap text-sm leading-6 ${m.role === "user" ? "ml-auto max-w-[85%] rounded-xl rounded-br bg-raised px-4 py-2.5" : "max-w-prose"}`}>{m.role === "assistant" ? <Text s={m.content} /> : m.content}</div>)}
          {busy && <p className="text-sm text-faint">ვამოწმებ…</p>}
          <div ref={end} />
        </div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(q); }} className="border-t border-line p-3"><div className="mx-auto flex max-w-3xl gap-2">
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="დაწერეთ კითხვა" aria-label="კითხვა" />
        <button className="btn" disabled={busy}>გაგზავნა</button>
      </div></form>
    </section>
  );
}
