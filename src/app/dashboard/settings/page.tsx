import { requireWedding } from "@/lib/auth";
import { db } from "@/lib/db";
import { invitePartner, deleteAccount } from "@/app/actions/settings";
import Members from "./members";

export default async function SettingsPage() {
  const { user, w } = await requireWedding();
  const members = db.prepare("SELECT u.id,u.name,u.email,m.role FROM members m JOIN users u ON u.id=m.user_id WHERE m.wedding_id=?").all(w.id) as { id: number; name: string; email: string; role: string }[];
  const invites = db.prepare("SELECT email FROM partner_invites WHERE wedding_id=?").all(w.id) as { email: string }[];
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="h1">პარამეტრები</h1>
      <div className="card space-y-3">
        <h2 className="font-semibold">პარტნიორის წვდომა</h2>
        <p className="text-sm text-stone-600">მოიწვიეთ პარტნიორი ან ოჯახის წევრი — დარეგისტრირდება ამ ელფოსტით და იმავე დაფას ნახავს.</p>
        <Members members={members} invites={invites.map((i) => i.email)} me={user.id} />
        <form action={invitePartner} className="flex gap-2"><input name="email" type="email" required className="input" placeholder="partner@mail.com" /><button className="btn">მოწვევა</button></form>
      </div>
      <div className="card text-sm text-stone-600">
        <h2 className="font-semibold text-ink">ღონისძიების დეტალები</h2>
        <p className="mt-1">სახელები, თარიღი, ლოკაცია და RSVP ვადა იცვლება <a href="/dashboard/invitation" className="text-rose-brand">მოსაწვევის</a> გვერდზე.</p>
      </div>
      <form action={deleteAccount} className="card space-y-2 border-red-200">
        <h2 className="font-semibold text-red-700">ანგარიშის წაშლა</h2>
        <p className="text-sm text-stone-600">წაიშლება ანგარიში{members.find((m) => m.id === user.id)?.role === "owner" ? ", ქორწილი, სტუმრები და მოსაწვევი" : ""}. ქმედება შეუქცევადია. დასადასტურებლად ჩაწერეთ „წაშლა“.</p>
        <div className="flex gap-2"><input name="confirm" className="input" /><button className="rounded-xl bg-red-600 px-4 text-sm text-white">წაშლა</button></div>
      </form>
    </div>
  );
}
