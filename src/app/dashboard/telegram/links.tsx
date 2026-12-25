"use client";
import { useState } from "react";
import { Check, Copy, Search } from "lucide-react";

export default function LinkList({ bot, guests, names }: { bot: string; guests: { id: number; name: string; token: string }[]; names: string }) {
  const [q, setQ] = useState(""); const [copied, setCopied] = useState(0);
  const link = (t: string) => `https://t.me/${bot}?start=${t}`;
  const msg = (n: string) => `${n}, გეპატიჟებით ${names}-ის ქორწილში. დააჭირეთ ბმულს და შემდეგ „Start“-ს. იქ ნახავთ მოსაწვევს და დაადასტურებთ დასწრებას:`;
  const list = guests.filter((g) => g.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <section className="card">
      <h2 className="h2">მიუბმელი სტუმრები <span className="num font-normal text-faint">{guests.length}</span></h2>
      <p className="mt-1 text-[13px] leading-5 text-soft">„გაზიარება“ ხსნის Telegram-ს. აირჩიეთ კონტაქტი და გაუგზავნეთ მისი პერსონალური ბმული.</p>
      <div className="relative mt-4"><Search size={16} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-3 text-faint" /><input className="input pl-9" placeholder="ძებნა" aria-label="ძებნა" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <ul className="mt-2 max-h-[440px] divide-y divide-line overflow-y-auto text-sm">
        {list.map((g) => (
          <li key={g.id} className="flex h-12 items-center justify-between gap-3">
            <span className="truncate">{g.name}</span>
            <span className="flex shrink-0 gap-1.5">
              <a className="btn-ghost btn-sm" target="_blank" href={`https://t.me/share/url?url=${encodeURIComponent(link(g.token))}&text=${encodeURIComponent(msg(g.name))}`}>გაზიარება</a>
              <button className="icon-btn" title="კოპირება" aria-label={`${g.name}: ბმულის კოპირება`} onClick={async () => { await navigator.clipboard.writeText(`${msg(g.name)}\n${link(g.token)}`); setCopied(g.id); setTimeout(() => setCopied(0), 1500); }}>{copied === g.id ? <Check size={16} strokeWidth={1.5} /> : <Copy size={16} strokeWidth={1.5} />}</button>
            </span>
          </li>
        ))}
        {list.length === 0 && <li className="py-10 text-center text-soft">{guests.length ? "ასეთი სტუმარი ვერ მოიძებნა" : "ყველა მიბმულია"}</li>}
      </ul>
    </section>
  );
}
