"use client";
import { useMemo, useState, useTransition } from "react";
import type { GuestRow } from "@/lib/stats";
import { deleteGuest, setGuestRsvp, unlockRsvp, updateGuest } from "@/app/actions/guests";

const RSVP: Record<string, [string, string]> = {
  pending: ["უპასუხო", "bg-stone-100 text-stone-600"], yes: ["მოდის", "bg-emerald-100 text-emerald-700"],
  no: ["ვერ მოდის", "bg-red-100 text-red-700"], maybe: ["არ იცის", "bg-amber-100 text-amber-700"],
};
const SIDE: Record<string, string> = { bride: "პატარძალი", groom: "სასიძო", both: "საერთო" };

export default function GuestTable({ guests, tables, groups, inviteBase, bot, published }: { guests: GuestRow[]; tables: { id: number; name: string }[]; groups: string[]; inviteBase: string; bot: string | null; published: boolean }) {
  const [q, setQ] = useState(""); const [group, setGroup] = useState(""); const [rsvp, setRsvp] = useState(""); const [side, setSide] = useState("");
  const [edit, setEdit] = useState<number | null>(null); const [copied, setCopied] = useState(""); const [, start] = useTransition();
  const tname = Object.fromEntries(tables.map((t) => [t.id, t.name]));
  const list = useMemo(() => guests.filter((g) =>
    (!q || g.name.toLowerCase().includes(q.toLowerCase())) && (!group || g.group_name === group) && (!rsvp || g.rsvp === rsvp) && (!side || g.side === side)), [guests, q, group, rsvp, side]);
  const copy = async (text: string, key: string) => { await navigator.clipboard.writeText(text); setCopied(key); setTimeout(() => setCopied(""), 1500); };

  return (
    <div className="card overflow-hidden p-0">
      <div className="flex flex-wrap gap-2 border-b border-stone-200 p-3">
        <input className="input max-w-56" placeholder="🔍 ძებნა" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input w-auto" value={group} onChange={(e) => setGroup(e.target.value)}><option value="">ყველა ჯგუფი</option>{groups.map((g) => <option key={g}>{g}</option>)}</select>
        <select className="input w-auto" value={side} onChange={(e) => setSide(e.target.value)}><option value="">ორივე მხარე</option>{Object.entries(SIDE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select className="input w-auto" value={rsvp} onChange={(e) => setRsvp(e.target.value)}><option value="">ყველა პასუხი</option>{Object.entries(RSVP).map(([k, [v]]) => <option key={k} value={k}>{v}</option>)}</select>
        <span className="ml-auto self-center text-xs text-stone-500">{list.length} სტუმარი</span>
      </div>
      {!published && guests.length > 0 && <p className="bg-amber-50 px-4 py-2 text-xs text-amber-800">მოსაწვევი ჯერ არ არის გამოქვეყნებული — ბმულები სტუმრებისთვის გამოქვეყნების შემდეგ იმუშავებს.</p>}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-left text-xs text-stone-500">
            <tr><th className="p-3">სახელი</th><th className="p-3">ჯგუფი</th><th className="p-3">მხარე</th><th className="p-3">პასუხი</th><th className="p-3">მაგიდა</th><th className="p-3">ბმულები</th><th className="p-3"></th></tr>
          </thead>
          <tbody>
            {list.map((g) => edit === g.id ? (
              <tr key={g.id} className="border-t border-stone-100 bg-rose-50/40">
                <td colSpan={7} className="p-3">
                  <form action={(f) => start(async () => { await updateGuest(f); setEdit(null); })} className="grid gap-2 md:grid-cols-8">
                    <input type="hidden" name="id" value={g.id} />
                    <input name="name" defaultValue={g.name} className="input md:col-span-2" />
                    <input name="group" defaultValue={g.group_name || ""} className="input" list="groups" placeholder="ჯგუფი" />
                    <select name="side" defaultValue={g.side || ""} className="input"><option value="">მხარე</option>{Object.entries(SIDE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                    <input name="plus_ones" type="number" min="0" defaultValue={g.plus_ones} className="input" title="თანმხლები" />
                    <select name="rsvp" defaultValue={g.rsvp} className="input">{Object.entries(RSVP).map(([k, [v]]) => <option key={k} value={k}>{v}</option>)}</select>
                    <input name="rsvp_count" type="number" min="0" defaultValue={g.rsvp_count || 1 + g.plus_ones} className="input" title="მოსული რაოდენობა" />
                    <input name="phone" defaultValue={g.phone || ""} className="input" placeholder="ტელეფონი" />
                    <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="family" defaultChecked={!!g.family} /> ოჯახით</label>
                    <div className="flex gap-2 md:col-span-2"><button className="btn btn-sm">შენახვა</button><button type="button" className="btn-ghost btn-sm" onClick={() => setEdit(null)}>გაუქმება</button></div>
                  </form>
                </td>
              </tr>
            ) : (
              <tr key={g.id} className="border-t border-stone-100 hover:bg-stone-50/60">
                <td className="p-3">
                  <div className="font-medium">{g.name}{g.plus_ones > 0 && <span className="text-stone-500"> +{g.plus_ones}</span>}{g.family ? <span className="text-stone-500"> · ოჯახით</span> : null}</div>
                  {g.rsvp_note && <div className="text-xs text-stone-500">💬 {g.rsvp_note}</div>}
                  {g.source === "public" && <div className="text-xs text-violet-600">საჯარო ფორმიდან</div>}
                </td>
                <td className="p-3 text-stone-600">{g.group_name || "—"}</td>
                <td className="p-3 text-stone-600">{SIDE[g.side || ""] || "—"}</td>
                <td className="p-3">
                  <select value={g.rsvp} onChange={(e) => start(() => setGuestRsvp(g.id, e.target.value))} className={`chip cursor-pointer border-0 ${RSVP[g.rsvp][1]}`}>
                    {Object.entries(RSVP).map(([k, [v]]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  {g.rsvp === "yes" && <span className="ml-1 text-xs text-stone-500">{g.rsvp_count}</span>}
                  {g.rsvp_locked ? <button title="ხელახლა პასუხის ნება" onClick={() => start(() => unlockRsvp(g.id))} className="ml-1 text-xs">🔒</button> : null}
                  {g.opened_at && <div className="text-[10px] text-stone-400">👁 გახსნილია</div>}
                </td>
                <td className="p-3 text-stone-600">{g.table_id ? tname[g.table_id] : "—"}</td>
                <td className="p-3">
                  <div className="flex gap-1">
                    <button className="btn-ghost btn-sm" onClick={() => copy(`${inviteBase}?g=${g.token}`, `l${g.id}`)}>{copied === `l${g.id}` ? "✓" : "🔗"} ბმული</button>
                    {bot && (g.tg_chat_id ? <span className="chip bg-sky-100 text-sky-700">✈️ {g.tg_username ? "@" + g.tg_username : "მიბმული"}</span>
                      : <button className="btn-ghost btn-sm" onClick={() => copy(`https://t.me/${bot}?start=${g.token}`, `t${g.id}`)}>{copied === `t${g.id}` ? "✓" : "✈️"} TG</button>)}
                  </div>
                </td>
                <td className="p-3 text-right whitespace-nowrap">
                  <button className="text-xs text-stone-500 hover:underline" onClick={() => setEdit(g.id)}>შეცვლა</button>
                  <button className="ml-2 text-xs text-red-500 hover:underline" onClick={() => confirm(`წავშალოთ ${g.name}?`) && start(() => deleteGuest(g.id))}>წაშლა</button>
                </td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-stone-500">სტუმრები ჯერ არ არის</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
