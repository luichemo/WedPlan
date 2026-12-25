"use client";
import { useMemo, useState, useTransition } from "react";
import { Check, Eye, Link2, Lock, Pencil, Search, Send, Trash2 } from "lucide-react";
import { Dot, type Tone } from "@/components/Page";
import type { GuestRow } from "@/lib/types";
import { guestUrl } from "@/lib/util";
import { deleteGuest, setGuestRsvp, unlockRsvp, updateGuest } from "@/lib/actions/guests";

const RSVP: Record<string, [string, Tone]> = { pending: ["უპასუხო", "wait"], yes: ["მოდის", "print"], no: ["ვერ მოდის", "bad"], maybe: ["არ იცის", "warn"] };
const SIDE: Record<string, string> = { bride: "პატარძალი", groom: "სასიძო", both: "საერთო" };

export default function GuestTable({ guests, tables, groups, bot, published }: { guests: GuestRow[]; tables: { id: number; name: string }[]; groups: string[]; bot: string | null; published: boolean }) {
  const [q, setQ] = useState(""); const [group, setGroup] = useState(""); const [rsvp, setRsvp] = useState(""); const [side, setSide] = useState("");
  const [edit, setEdit] = useState<number | null>(null); const [copied, setCopied] = useState(""); const [, start] = useTransition();
  const tname = Object.fromEntries(tables.map((t) => [t.id, t.name]));
  const list = useMemo(() => guests.filter((g) =>
    (!q || g.name.toLowerCase().includes(q.toLowerCase())) && (!group || g.group_name === group) && (!rsvp || g.rsvp === rsvp) && (!side || g.side === side)), [guests, q, group, rsvp, side]);
  const copy = async (text: string, key: string) => { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(""), 1500); };
  const cell = "whitespace-nowrap px-4 py-2.5 max-xl:hidden";

  return (
    <section className="card relative overflow-hidden p-0">
      <div className="grid grid-cols-2 gap-2 border-b border-line p-3 md:flex md:items-center">
        <div className="relative col-span-2 md:min-w-0 md:max-w-60 md:flex-1"><Search size={16} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-3 text-faint" /><input className="input pl-9" placeholder="ძებნა" aria-label="ძებნა" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input md:w-40" aria-label="ჯგუფი" value={group} onChange={(e) => setGroup(e.target.value)}><option value="">ყველა ჯგუფი</option>{groups.map((g) => <option key={g}>{g}</option>)}</select>
        <select className="input md:w-36" aria-label="მხარე" value={side} onChange={(e) => setSide(e.target.value)}><option value="">ორივე მხარე</option>{Object.entries(SIDE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select className="input md:w-36" aria-label="პასუხი" value={rsvp} onChange={(e) => setRsvp(e.target.value)}><option value="">ყველა პასუხი</option>{Object.entries(RSVP).map(([k, [v]]) => <option key={k} value={k}>{v}</option>)}</select>
        <span className="num self-center whitespace-nowrap text-right text-[13px] text-faint md:ml-auto md:pr-1">{list.length} სტუმარი</span>
      </div>
      {!published && guests.length > 0 && <p className="border-b border-line bg-raised px-4 py-2.5 text-[13px] text-soft">მოსაწვევი ჯერ არ არის გამოქვეყნებული. ბმულები სტუმრებისთვის გამოქვეყნების შემდეგ იმუშავებს.</p>}
      <table className="w-full text-sm">
        <thead className="border-b border-line max-md:hidden">
          <tr><th className="th max-xl:w-full">სახელი</th><th className="th max-xl:hidden">ჯგუფი</th><th className="th max-xl:hidden">მხარე</th><th className="th">პასუხი</th><th className="th max-xl:hidden">მაგიდა</th><th className="th">ბმულები</th><th className="th"><span className="sr-only">მოქმედება</span></th></tr>
        </thead>
        <tbody className="divide-y divide-line">
          {list.map((g) => edit === g.id ? (
            <tr key={g.id} className="bg-page">
              <td colSpan={7} className="p-4">
                <form action={(f) => start(async () => { await updateGuest(f); setEdit(null); })} className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
                  <input type="hidden" name="id" value={g.id} />
                  <div className="col-span-2"><label className="label">სახელი</label><input name="name" defaultValue={g.name} className="input" /></div>
                  <div><label className="label">ჯგუფი</label><input name="group" defaultValue={g.group_name || ""} className="input" list="groups" /></div>
                  <div><label className="label">მხარე</label><select name="side" defaultValue={g.side || ""} className="input"><option value="">—</option>{Object.entries(SIDE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
                  <div><label className="label">თანმხლები</label><input name="plus_ones" type="number" min="0" defaultValue={g.plus_ones} className="input" /></div>
                  <div><label className="label">პასუხი</label><select name="rsvp" defaultValue={g.rsvp} className="input">{Object.entries(RSVP).map(([k, [v]]) => <option key={k} value={k}>{v}</option>)}</select></div>
                  <div><label className="label">რამდენი მოდის</label><input name="rsvp_count" type="number" min="0" defaultValue={g.rsvp_count || 1 + g.plus_ones} className="input" /></div>
                  <div><label className="label">ტელეფონი</label><input name="phone" defaultValue={g.phone || ""} className="input" /></div>
                  <div className="col-span-full flex flex-wrap items-center gap-3"><label className="check mr-auto"><input type="checkbox" name="family" defaultChecked={!!g.family} />ოჯახით</label>
                    <button type="button" className="btn-ghost" onClick={() => setEdit(null)}>გაუქმება</button><button className="btn">შენახვა</button></div>
                </form>
              </td>
            </tr>
          ) : (
            <tr key={g.id} className="transition-colors hover:bg-page max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:items-center max-md:py-2">
              <td className="px-4 py-2.5 max-md:col-span-2 max-md:pb-1">
                <div className="font-medium xl:whitespace-nowrap">{g.name}<span className="num font-normal text-faint">{g.plus_ones > 0 && ` +${g.plus_ones}`}{g.family ? " ოჯახით" : ""}</span></div>
                <div className="text-[13px] leading-5 text-faint xl:hidden">{[g.group_name, SIDE[g.side || ""], g.table_id && tname[g.table_id]].filter(Boolean).join(", ")}</div>
                {g.rsvp_note && <div className="text-[13px] leading-5 text-soft">„{g.rsvp_note}“</div>}
                {g.source === "public" && <div className="text-[13px] leading-5 text-faint">საჯარო ფორმიდან</div>}
              </td>
              <td className={`${cell} text-soft`}>{g.group_name || "—"}</td>
              <td className={`${cell} text-soft`}>{SIDE[g.side || ""] || "—"}</td>
              <td className="px-4 py-2 max-md:order-1 max-md:py-0.5 max-md:pl-1.5">
                <div className="flex items-center gap-1">
                  <span className="relative inline-flex items-center"><span className="pointer-events-none absolute left-2.5 flex"><Dot tone={RSVP[g.rsvp][1]} /></span>
                    <select value={g.rsvp} aria-label={`${g.name}: პასუხი`} onChange={(e) => start(() => setGuestRsvp(g, e.target.value))} className="input h-8 w-[136px] border-transparent bg-transparent pl-7 text-[13px] hover:border-edge">
                      {Object.entries(RSVP).map(([k, [v]]) => <option key={k} value={k}>{v}</option>)}
                    </select></span>
                  <span className="num w-5 text-[13px] text-faint max-md:empty:hidden" title="რამდენი მოდის">{g.rsvp === "yes" && g.rsvp_count}</span>
                  <span className="grid w-6 place-items-center text-faint max-md:empty:hidden">{g.opened_at && <span title="მოსაწვევი ნახა"><Eye size={16} strokeWidth={1.5} role="img" aria-label="მოსაწვევი ნახა" /></span>}</span>
                  <span className="w-7 max-md:empty:hidden">{g.rsvp_locked && <button title="ხელახლა პასუხის ნება" aria-label={`${g.name}: ხელახლა პასუხის ნება`} onClick={() => start(() => unlockRsvp(g.id))} className="icon-btn size-7"><Lock size={16} strokeWidth={1.5} /></button>}</span>
                </div>
              </td>
              <td className={`${cell} text-soft`}>{g.table_id ? tname[g.table_id] : "—"}</td>
              <td className="px-4 py-2 max-md:order-3 max-md:col-span-2 max-md:pt-1">
                <div className="flex items-center gap-1.5 whitespace-nowrap">
                  <button className="btn-ghost btn-sm" onClick={() => copy(guestUrl(g.token), `l${g.id}`)}>{copied === `l${g.id}` ? <Check size={16} strokeWidth={1.5} /> : <Link2 size={16} strokeWidth={1.5} />}ბმული</button>
                  {bot && (g.tg_chat_id ? <span className="flex items-center gap-1.5 px-1.5 text-[13px] text-soft"><Send size={16} strokeWidth={1.5} className="text-print" />{g.tg_username ? "@" + g.tg_username : "მიბმული"}</span>
                    : <button className="btn-ghost btn-sm" title="Telegram ბმულის კოპირება" onClick={() => copy(`https://t.me/${bot}?start=${g.token}`, `t${g.id}`)}>{copied === `t${g.id}` ? <Check size={16} strokeWidth={1.5} /> : <Send size={16} strokeWidth={1.5} />}TG</button>)}
                </div>
              </td>
              <td className="px-3 py-2 max-md:order-2 max-md:py-0.5">
                <div className="flex justify-end">
                  <button className="icon-btn" title="შეცვლა" aria-label={`${g.name}: შეცვლა`} onClick={() => setEdit(g.id)}><Pencil size={16} strokeWidth={1.5} /></button>
                  <button className="icon-btn hover:text-bad" title="წაშლა" aria-label={`${g.name}: წაშლა`} onClick={() => confirm(`წავშალოთ ${g.name}?`) && start(() => deleteGuest(g.id))}><Trash2 size={16} strokeWidth={1.5} /></button>
                </div>
              </td>
            </tr>
          ))}
          {list.length === 0 && <tr><td colSpan={7} className="px-4 py-12 text-center text-soft">{guests.length ? "ასეთი სტუმარი ვერ მოიძებნა" : "სტუმრები ჯერ არ არის"}</td></tr>}
        </tbody>
      </table>
    </section>
  );
}
