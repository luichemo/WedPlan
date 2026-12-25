"use client";
import { Plus } from "lucide-react";
import Loading from "@/components/Loading";
import { Head } from "@/components/Page";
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
    <div className="space-y-6">
      <Head title="მაგიდების განლაგება" sub={<>{tables.length} მაგიდა · {cap} ადგილი · საჭიროა {need} ადგილი{cap < need && <span className="text-bad"> (აკლია {need - cap})</span>}</>}>
        <form action={addTables} className="flex flex-wrap items-end gap-3">
          <div><label className="label" htmlFor="count">რაოდენობა</label><input id="count" name="count" type="number" min="1" defaultValue={1} className="input w-24" /></div>
          <div><label className="label" htmlFor="capacity">ადგილები</label><input id="capacity" name="capacity" type="number" min="1" defaultValue={10} className="input w-24" /></div>
          <div><label className="label" htmlFor="shape">ფორმა</label><select id="shape" name="shape" className="input w-40"><option value="round">მრგვალი</option><option value="rect">მართკუთხა</option><option value="long">გრძელი სუფრა</option></select></div>
          <button className="btn"><Plus size={16} strokeWidth={1.5} />მაგიდა</button>
        </form>
      </Head>
      <Board tables={tables} guests={guests} />
    </div>
  );
}
