"use client";
import Loading from "@/components/Loading";
import { useQuery } from "@/lib/data";
import { useWedding } from "@/lib/session";
import { guestsOf, guestStats, tablesOf } from "@/lib/stats";
import { RSVP_LABEL, type GuestRow, type SeatTable } from "@/lib/types";
import { guestUrl, saveCSV } from "@/lib/util";
import { GROUPS_DEFAULT } from "@/lib/content";
import { addGuest, bulkAdd, importCSV } from "@/lib/actions/guests";
import { botStatus } from "@/lib/actions/telegram";
import GuestTable from "./table";

const SIDE: Record<string, string> = { bride: "პატარძალი", groom: "სასიძო", both: "საერთო" };
function exportCSV(guests: GuestRow[], tables: SeatTable[]) {
  const tname = Object.fromEntries(tables.map((t) => [t.id, t.name]));
  saveCSV("guests.csv", [["სახელი", "ჯგუფი", "მხარე", "თანმხლები", "ტელეფონი", "პასუხი", "რაოდენობა", "შენიშვნა", "მაგიდა", "Telegram", "პერსონალური ბმული"],
    ...guests.map((g) => [g.name, g.group_name, SIDE[g.side || ""], g.plus_ones, g.phone, RSVP_LABEL[g.rsvp], g.rsvp_count || "", g.rsvp_note, g.table_id ? tname[g.table_id] : "", g.tg_chat_id ? "კი" : "", guestUrl(g.token)])]);
}

export default function GuestsPage() {
  const { w } = useWedding();
  const { data, error } = useQuery(async () => {
    const [guests, tables] = await Promise.all([guestsOf(w.id), tablesOf(w.id)]);
    return { guests, tables };
  });
  const { data: tg } = useQuery(() => botStatus());
  if (!data) return <Loading error={error} />;
  const { guests, tables } = data;
  const s = guestStats(guests);
  const groups = Array.from(new Set([...GROUPS_DEFAULT, ...guests.map((g) => g.group_name).filter(Boolean) as string[]]));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="h1">სტუმრები</h1>
          <p className="text-sm text-stone-600">{s.guests} ჩანაწერი · მოწვეული {s.invited} · მოდის {s.people} · ვერ მოდის {s.no} · უპასუხო {s.pending + s.maybe} · Telegram {s.telegram}</p>
        </div>
        <button onClick={() => exportCSV(guests, tables)} className="btn-ghost">⬇️ CSV / Excel ექსპორტი</button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <form action={addGuest} className="card space-y-2">
          <h2 className="font-semibold">სტუმრის დამატება</h2>
          <input name="name" className="input" placeholder="სახელი და გვარი" required />
          <div className="grid grid-cols-2 gap-2">
            <input name="group" className="input" placeholder="ჯგუფი" list="groups" />
            <select name="side" className="input"><option value="">მხარე</option><option value="bride">პატარძალი</option><option value="groom">სასიძო</option><option value="both">საერთო</option></select>
            <input name="plus_ones" type="number" min="0" max="20" className="input" placeholder="თანმხლები" />
            <input name="phone" className="input" placeholder="ტელეფონი" />
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="family" /> „ოჯახით“</label>
          <button className="btn w-full">დამატება</button>
        </form>
        <form action={bulkAdd} className="card space-y-2">
          <h2 className="font-semibold">სიის ჩასმა</h2>
          <textarea name="names" rows={4} className="input" placeholder={"ერთი სტუმარი ერთ ხაზზე\nნინო ბერიძე +1\nდავით კაპანაძე"} required />
          <div className="grid grid-cols-2 gap-2">
            <input name="group" className="input" placeholder="ჯგუფი" list="groups" />
            <select name="side" className="input"><option value="">მხარე</option><option value="bride">პატარძალი</option><option value="groom">სასიძო</option><option value="both">საერთო</option></select>
          </div>
          <button className="btn w-full">ყველას დამატება</button>
        </form>
        <form action={importCSV} className="card space-y-2">
          <h2 className="font-semibold">Excel / CSV იმპორტი</h2>
          <p className="text-xs text-stone-500">სვეტები: სახელი, ჯგუფი, მხარე, თანმხლები, ტელეფონი. Excel-იდან შეინახეთ როგორც „CSV UTF-8“.</p>
          <input type="file" name="file" accept=".csv,text/csv" className="input" required />
          <button className="btn w-full">იმპორტი</button>
        </form>
      </div>
      <datalist id="groups">{groups.map((g) => <option key={g} value={g} />)}</datalist>

      <GuestTable guests={guests} tables={tables} groups={groups} bot={tg?.bot || null} published={w.published} />
    </div>
  );
}
