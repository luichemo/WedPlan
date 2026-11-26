"use client";
import { useOptimistic, useState, useTransition } from "react";
import { assignGuest, deleteTable, updateTable } from "@/app/actions/seating";

type G = { id: number; name: string; group: string | null; rsvp: string; seats: number; table_id: number | null };
type T = { id: number; name: string; capacity: number; shape: string };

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
  const Chip = ({ g }: { g: G }) => (
    <div draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", String(g.id))}
      className={`cursor-grab rounded-lg border px-2 py-1 text-xs active:cursor-grabbing ${g.rsvp === "yes" ? "border-emerald-200 bg-emerald-50" : "border-stone-200 bg-white"}`}>
      {g.name}{g.seats > 1 && <b className="text-stone-500"> +{g.seats - 1}</b>}
    </div>
  );
  const unseated = list.filter((g) => !g.table_id && (!filter || g.name.toLowerCase().includes(filter.toLowerCase()) || g.group === filter));
  const groups = Array.from(new Set(list.map((g) => g.group).filter(Boolean))) as string[];

  return (
    <div className="grid gap-4 lg:grid-cols-4">
      <div onDragOver={(e) => { e.preventDefault(); setOver("none"); }} onDragLeave={() => setOver(null)} onDrop={drop(null)}
        className={`card h-fit lg:sticky lg:top-4 ${over === "none" ? "ring-2 ring-rose-brand" : ""}`}>
        <h2 className="font-semibold">დაუსმელი ({unseated.reduce((a, g) => a + g.seats, 0)})</h2>
        <input className="input mt-2" placeholder="ძებნა ან ჯგუფი" value={filter} onChange={(e) => setFilter(e.target.value)} list="sg" />
        <datalist id="sg">{groups.map((g) => <option key={g} value={g} />)}</datalist>
        <div className="mt-3 flex max-h-[60vh] flex-wrap gap-1.5 overflow-y-auto">{unseated.map((g) => <Chip key={g.id} g={g} />)}</div>
        <p className="mt-3 text-xs text-stone-500">გადაათრიეთ სტუმარი მაგიდაზე. თანმხლებები ავტომატურად მიჰყვებიან. მწვანე = დადასტურებული.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:col-span-3 xl:grid-cols-3">
        {tables.map((t) => {
          const seated = list.filter((g) => g.table_id === t.id);
          const used = seated.reduce((a, g) => a + g.seats, 0);
          const full = used > t.capacity;
          return (
            <div key={t.id} onDragOver={(e) => { e.preventDefault(); setOver(t.id); }} onDragLeave={() => setOver(null)} onDrop={drop(t.id)}
              className={`card min-h-40 ${over === t.id ? "ring-2 ring-rose-brand" : ""} ${t.shape === "round" ? "rounded-[2rem]" : ""}`}>
              <div className="flex items-center gap-2">
                <input defaultValue={t.name} onBlur={(e) => e.target.value !== t.name && start(() => updateTable(t.id, e.target.value, t.capacity))} className="w-full bg-transparent font-semibold outline-none" />
                <span className={`chip ${full ? "bg-red-100 text-red-700" : used === t.capacity ? "bg-emerald-100 text-emerald-700" : "bg-stone-100 text-stone-600"}`}>
                  {used}/<input type="number" min={1} defaultValue={t.capacity} onBlur={(e) => Number(e.target.value) !== t.capacity && start(() => updateTable(t.id, t.name, Number(e.target.value)))} className="w-8 bg-transparent outline-none" />
                </span>
                <button onClick={() => confirm(`წავშალოთ ${t.name}?`) && start(() => deleteTable(t.id))} className="text-xs text-stone-400 hover:text-red-500">✕</button>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">{seated.map((g) => <Chip key={g.id} g={g} />)}</div>
            </div>
          );
        })}
        {tables.length === 0 && <div className="card text-center text-sm text-stone-500 sm:col-span-2">დაამატეთ მაგიდები ზემოთ ფორმით</div>}
      </div>
    </div>
  );
}
