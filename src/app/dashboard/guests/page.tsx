import { requireWedding } from "@/lib/auth";
import { guestsOf, weddingStats } from "@/lib/stats";
import { db } from "@/lib/db";
import { botUsername } from "@/lib/telegram";
import { baseUrl } from "@/lib/util";
import { GROUPS_DEFAULT } from "@/lib/content";
import { addGuest, bulkAdd, importCSV } from "@/app/actions/guests";
import GuestTable from "./table";

export default async function GuestsPage() {
  const { w } = await requireWedding();
  const guests = guestsOf(w.id);
  const s = weddingStats(w.id, w.date, w.budget_total);
  const tables = db.prepare("SELECT id,name FROM tables WHERE wedding_id=?").all(w.id) as { id: number; name: string }[];
  const groups = Array.from(new Set([...GROUPS_DEFAULT, ...guests.map((g) => g.group_name).filter(Boolean) as string[]]));
  const bot = await botUsername();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="h1">სტუმრები</h1>
          <p className="text-sm text-stone-600">{s.guests} ჩანაწერი · მოწვეული {s.invited} · მოდის {s.people} · ვერ მოდის {s.no} · უპასუხო {s.pending + s.maybe} · Telegram {s.telegram}</p>
        </div>
        <a href="/api/guests/export" className="btn-ghost">⬇️ CSV / Excel ექსპორტი</a>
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

      <GuestTable guests={guests} tables={tables} groups={groups} inviteBase={`${baseUrl()}/w/${w.slug}`} bot={bot} published={!!w.published} />
    </div>
  );
}
