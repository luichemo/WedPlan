"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import Loading from "@/components/Loading";
import { Head, Tabs } from "@/components/Page";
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
      <Head title="სტუმრები" sub={`${s.guests} ჩანაწერი · მოწვეული ${s.invited} · მოდის ${s.people} · ვერ მოდის ${s.no} · უპასუხო ${s.pending + s.maybe} · Telegram ${s.telegram}`}>
        <button onClick={() => exportCSV(guests, tables)} className="btn-ghost"><Download size={16} strokeWidth={1.5} />CSV ექსპორტი</button>
      </Head>
      <AddGuests />
      <datalist id="groups">{groups.map((g) => <option key={g} value={g} />)}</datalist>
      <GuestTable guests={guests} tables={tables} groups={groups} bot={tg?.bot || null} published={w.published} />
    </div>
  );
}

const WAYS = [["one", "ერთი სტუმარი"], ["list", "სიის ჩასმა"], ["csv", "CSV იმპორტი"]] as const;

function AddGuests() {
  const [way, setWay] = useState<(typeof WAYS)[number][0]>("one");
  const side = <select name="side" aria-label="მხარე" className="input"><option value="">მხარე</option><option value="bride">პატარძალი</option><option value="groom">სასიძო</option><option value="both">საერთო</option></select>;
  const group = <input name="group" className="input" placeholder="ჯგუფი" aria-label="ჯგუფი" list="groups" />;
  return (
    <section className="card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="h2">სტუმრის დამატება</h2>
        <Tabs items={WAYS} value={way} onChange={setWay} />
      </div>
      {way === "one" && (
        <form action={addGuest} className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))_auto_auto]">
          <input name="name" className="input col-span-2 xl:col-span-1" placeholder="სახელი და გვარი" aria-label="სახელი და გვარი" required />
          {group}{side}
          <input name="plus_ones" type="number" min="0" max="20" className="input" placeholder="თანმხლები" aria-label="თანმხლები" />
          <input name="phone" className="input" placeholder="ტელეფონი" aria-label="ტელეფონი" />
          <label className="check h-10 whitespace-nowrap"><input type="checkbox" name="family" />„ოჯახით“</label>
          <button className="btn max-md:col-span-1">დამატება</button>
        </form>
      )}
      {way === "list" && (
        <form action={bulkAdd} className="grid grid-cols-2 gap-3 md:grid-cols-[minmax(0,1fr)_200px_200px_auto] md:items-start">
          <textarea name="names" rows={4} className="input col-span-2 md:col-span-1" aria-label="სტუმრების სია" placeholder={"ერთი სტუმარი ერთ ხაზზე\nნინო ბერიძე +1\nდავით კაპანაძე"} required />
          {group}{side}
          <button className="btn col-span-2 md:col-span-1">ყველას დამატება</button>
        </form>
      )}
      {way === "csv" && (
        <form action={importCSV} className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1 basis-72"><input type="file" name="file" accept=".csv,text/csv" className="input" aria-label="CSV ფაილი" required />
            <p className="mt-2 text-[13px] leading-5 text-faint">სვეტები: სახელი, ჯგუფი, მხარე, თანმხლები, ტელეფონი. Excel-იდან შეინახეთ როგორც „CSV UTF-8“.</p></div>
          <button className="btn">იმპორტი</button>
        </form>
      )}
    </section>
  );
}
