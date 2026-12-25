"use client";
import { useOptimistic, useState, useTransition } from "react";
import { Search, Trash2 } from "lucide-react";
import { SeatKey } from "@/components/Page";
import { TableTop } from "@/components/Print";
import { assignGuest, deleteTable, updateTable } from "@/lib/actions/seating";
import { tableSeats } from "@/lib/stats";

type G = { id: number; name: string; group: string | null; rsvp: string; seats: number; table_id: number | null };
type T = { id: number; name: string; capacity: number; shape: string };

const Chip = ({ g }: { g: G }) => (
  <div draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", String(g.id))}
    className="flex cursor-grab items-center gap-2 rounded-lg border border-line bg-surface px-2 py-1 text-[13px] leading-5 transition-colors hover:border-edge active:cursor-grabbing">
    <i aria-hidden className={`size-2 shrink-0 rounded-full border border-print ${g.rsvp === "yes" ? "bg-print" : ""}`} />{g.name}{g.seats > 1 && <span className="num text-faint">+{g.seats - 1}</span>}
  </div>
);

export default function Board({ tables, guests }: { tables: T[]; guests: G[] }) {
  const [, start] = useTransition();
  const [list, move] = useOptimistic(guests, (s, m: { id: number; table: number | null }) => s.map((g) => (g.id === m.id ? { ...g, table_id: m.table } : g)));
  const [over, setOver] = useState<number | "none" | null>(null);
  const [filter, setFilter] = useState("");
  const drop = (table: number | null) => (e: React.DragEvent) => {
    e.preventDefault(); setOver(null);
    const id = Number(e.dataTransfer.getData("text/plain"));
    if (!id) return;
    start(async () => { move({ id, table }); await assignGuest(id, table); });
  };
  const leave = (e: React.DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(null); };
  const unseated = list.filter((g) => !g.table_id && (!filter || g.name.toLowerCase().includes(filter.toLowerCase()) || g.group === filter));
  const groups = Array.from(new Set(list.map((g) => g.group).filter(Boolean))) as string[];
  const target = "outline-2 outline-offset-[-1px] outline-print";

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      <section data-drop="none" onDragOver={(e) => { e.preventDefault(); setOver("none"); }} onDragLeave={leave} onDrop={drop(null)}
        className={`card lg:sticky lg:top-8 ${over === "none" ? target : ""}`}>
        <h2 className="h2">დაუსმელი <span className="num font-normal text-faint">{unseated.reduce((a, g) => a + g.seats, 0)}</span></h2>
        <div className="relative mt-3"><Search size={16} strokeWidth={1.5} className="pointer-events-none absolute left-3 top-3 text-faint" /><input className="input pl-9" placeholder="ძებნა ან ჯგუფი" aria-label="ძებნა ან ჯგუფი" value={filter} onChange={(e) => setFilter(e.target.value)} list="sg" /></div>
        <datalist id="sg">{groups.map((g) => <option key={g} value={g} />)}</datalist>
        <div className="mt-3 flex max-h-[52vh] flex-wrap gap-1.5 overflow-y-auto">{unseated.map((g) => <Chip key={g.id} g={g} />)}</div>
        <p className="mt-4 text-[13px] leading-5 text-faint">გადაიყვანეთ სტუმარი მაგიდაზე. თანმხლებები ავტომატურად მიჰყვებიან.</p>
      </section>
      <div>
        {tables.length > 0 && <SeatKey className="mb-4 lg:mb-3" />}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {tables.map((t) => {
            const seated = list.filter((g) => g.table_id === t.id);
            const { seats, used } = tableSeats(t, list);
            return (
              <section key={t.id} data-drop={t.id} onDragOver={(e) => { e.preventDefault(); setOver(t.id); }} onDragLeave={leave} onDrop={drop(t.id)}
                className={`card flex flex-col p-4 ${over === t.id ? target : ""} ${t.shape === "long" ? "sm:col-span-2" : ""}`}>
                <div className="flex items-center gap-1">
                  <input defaultValue={t.name} aria-label="მაგიდის სახელი" onBlur={(e) => e.target.value !== t.name && start(() => updateTable(t.id, e.target.value, t.capacity))} className="-ml-2 h-8 min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 font-medium transition-colors hover:border-edge focus:border-print focus:outline-none" />
                  <span className={`num flex items-center text-[13px] ${used > t.capacity ? "text-bad" : "text-faint"}`}>
                    <span className="-mr-1">{used}/</span><input type="number" min={1} aria-label="ადგილების რაოდენობა" defaultValue={t.capacity} onBlur={(e) => Number(e.target.value) !== t.capacity && start(() => updateTable(t.id, t.name, Number(e.target.value)))} className="h-8 w-8 rounded-lg border border-transparent bg-transparent px-1 transition-colors [appearance:textfield] hover:border-edge focus:border-print focus:outline-none [&::-webkit-inner-spin-button]:appearance-none" />
                  </span>
                  <button onClick={() => confirm(`წავშალოთ ${t.name}?`) && start(() => deleteTable(t.id))} title="მაგიდის წაშლა" aria-label={`${t.name}: წაშლა`} className="icon-btn hover:text-bad"><Trash2 size={16} strokeWidth={1.5} /></button>
                </div>
                <div className="grid h-52 grid-cols-1 place-items-center"><TableTop shape={t.shape} seats={seats} label={`${t.name}: ${used}/${t.capacity}`} className={t.shape === "long" ? "w-full max-w-[420px]" : t.shape === "rect" ? "w-56 max-w-full" : "w-48 max-w-full"} /></div>
                <div className="flex min-h-8 flex-wrap content-start gap-1.5">{seated.map((g) => <Chip key={g.id} g={g} />)}</div>
              </section>
            );
          })}
          {tables.length === 0 && (
            <div className="card grid place-items-center py-16 text-center sm:col-span-2 2xl:col-span-3"><div><TableTop shape="round" seats={Array.from({ length: 10 }, () => ({ state: "free" }))} className="mx-auto w-48" /><p className="mt-4 text-sm text-soft">დაამატეთ მაგიდები ზემოთ ფორმით</p></div></div>
          )}
        </div>
      </div>
    </div>
  );
}
