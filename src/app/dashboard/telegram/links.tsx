"use client";
import { useState } from "react";

export default function LinkList({ bot, guests, names }: { bot: string; guests: { id: number; name: string; token: string }[]; names: string }) {
  const [q, setQ] = useState(""); const [copied, setCopied] = useState(0);
  const link = (t: string) => `https://t.me/${bot}?start=${t}`;
  const msg = (n: string) => `${n}, გეპატიჟებით ${names}-ის ქორწილში 💍 დააჭირეთ ბმულს და შემდეგ „Start“-ს — იქ ნახავთ მოსაწვევს და დაადასტურებთ დასწრებას:`;
  const list = guests.filter((g) => g.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="card space-y-3">
      <h2 className="font-semibold">მიუბმელი სტუმრები ({guests.length})</h2>
      <p className="text-xs text-stone-500">„გაზიარება“ ხსნის Telegram-ს — აირჩიეთ კონტაქტი და გაუგზავნეთ მისი პერსონალური ბმული.</p>
      <input className="input" placeholder="🔍 ძებნა" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="max-h-[420px] divide-y divide-stone-100 overflow-y-auto text-sm">
        {list.map((g) => (
          <li key={g.id} className="flex items-center justify-between gap-2 py-2">
            <span className="truncate">{g.name}</span>
            <span className="flex shrink-0 gap-1">
              <a className="btn btn-sm" target="_blank" href={`https://t.me/share/url?url=${encodeURIComponent(link(g.token))}&text=${encodeURIComponent(msg(g.name))}`}>გაზიარება</a>
              <button className="btn-ghost btn-sm" onClick={async () => { await navigator.clipboard.writeText(`${msg(g.name)}\n${link(g.token)}`); setCopied(g.id); setTimeout(() => setCopied(0), 1500); }}>{copied === g.id ? "✓" : "კოპირება"}</button>
            </span>
          </li>
        ))}
        {list.length === 0 && <li className="py-6 text-center text-stone-500">ყველა მიბმულია 🎉</li>}
      </ul>
    </div>
  );
}
