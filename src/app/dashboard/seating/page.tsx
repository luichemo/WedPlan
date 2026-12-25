"use client";
import Loading from "@/components/Loading";
import { useQuery } from "@/lib/data";
import { useWedding } from "@/lib/session";
import { guestsOf, seatsOf, tablesOf } from "@/lib/stats";
import { addTables } from "@/lib/actions/seating";
import Board from "./board";

export default function SeatingPage() {
  const { w } = useWedding();
  const { data, error } = useQuery(async () => {
    const [list, tables] = await Promise.all([guestsOf(w.id), tablesOf(w.id)]);
    return { list, tables };
  });
  if (!data) return <Loading error={error} />;
  const { list, tables } = data;
  const guests = list.filter((g) => g.rsvp !== "no").map((g) => ({ id: g.id, name: g.name, group: g.group_name, rsvp: g.rsvp, seats: seatsOf(g), table_id: g.table_id }));
  const cap = tables.reduce((a, t) => a + t.capacity, 0);
  const need = guests.reduce((a, g) => a + g.seats, 0);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="h1">მაგიდების განლაგება</h1>
          <p className="text-sm text-stone-600">{tables.length} მაგიდა · {cap} ადგილი · საჭიროა {need} ადგილი {cap < need && <span className="text-red-600">(აკლია {need - cap})</span>}</p>
        </div>
        <form action={addTables} className="flex flex-wrap items-end gap-2">
          <div><label className="label">რაოდენობა</label><input name="count" type="number" min="1" defaultValue={1} className="input w-20" /></div>
          <div><label className="label">ადგილები</label><input name="capacity" type="number" min="1" defaultValue={10} className="input w-20" /></div>
          <div><label className="label">ფორმა</label><select name="shape" className="input w-auto"><option value="round">მრგვალი</option><option value="rect">მართკუთხა</option><option value="long">გრძელი (სუფრა)</option></select></div>
          <button className="btn">+ მაგიდა</button>
        </form>
      </div>
      <Board tables={tables} guests={guests} />
    </div>
  );
}
