"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Loading from "@/components/Loading";
import { useQuery } from "@/lib/data";
import { useWedding } from "@/lib/session";
import { must, sb } from "@/lib/supabase";
import { baseUrl } from "@/lib/util";
import { invitePartner, deleteAccount } from "@/lib/actions/settings";
import Members from "./members";

type Member = { role: string; profiles: { id: string; name: string; email: string } };

export default function SettingsPage() {
  const { user, w } = useWedding();
  const router = useRouter();
  const [busy, setBusy] = useState(false); const [failed, setFailed] = useState("");
  const { data, error } = useQuery(async () => {
    const [m, invites] = await Promise.all([
      must(sb.from("members").select("role,profiles(id,name,email)").eq("wedding_id", w.id).order("role")),
      must(sb.from("partner_invites").select("email").eq("wedding_id", w.id))]);
    return { members: (m as unknown as Member[]).map((x) => ({ ...x.profiles, role: x.role })), invites };
  });
  if (!data) return <Loading error={error} />;
  const { members, invites } = data;
  const owner = members.find((m) => m.id === user.id)?.role === "owner";
  async function remove(f: FormData) {
    if (String(f.get("confirm")).trim() !== "წაშლა") return setFailed("დასადასტურებლად ჩაწერეთ „წაშლა“");
    setBusy(true); setFailed("");
    try { await deleteAccount(owner); router.replace("/"); } catch (e) { setFailed((e as Error).message); setBusy(false); }
  }
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="h1">პარამეტრები</h1>
      <div className="card space-y-3">
        <h2 className="font-semibold">პარტნიორის წვდომა</h2>
        <p className="text-sm text-stone-600">მოიწვიეთ პარტნიორი ან ოჯახის წევრი — დარეგისტრირდება ამ ელფოსტით და იმავე დაფას ნახავს. წერილი ავტომატურად არ იგზავნება — გაუზიარეთ ბმული: <span className="break-all">{baseUrl()}/register/</span></p>
        <Members members={members} invites={invites.map((i) => i.email)} me={user.id} />
        <form action={invitePartner} className="flex gap-2"><input name="email" type="email" required className="input" placeholder="partner@mail.com" /><button className="btn">მოწვევა</button></form>
      </div>
      <div className="card text-sm text-stone-600">
        <h2 className="font-semibold text-ink">ღონისძიების დეტალები</h2>
        <p className="mt-1">სახელები, თარიღი, ლოკაცია და RSVP ვადა იცვლება <Link href="/dashboard/invitation" className="text-rose-brand">მოსაწვევის</Link> გვერდზე.</p>
      </div>
      <form action={remove} className="card space-y-2 border-red-200">
        <h2 className="font-semibold text-red-700">ანგარიშის წაშლა</h2>
        <p className="text-sm text-stone-600">წაიშლება ანგარიში{owner ? ", ქორწილი, სტუმრები და მოსაწვევი" : ""}. ქმედება შეუქცევადია. დასადასტურებლად ჩაწერეთ „წაშლა“.</p>
        <div className="flex gap-2"><input name="confirm" className="input" /><button disabled={busy} className="rounded-xl bg-red-600 px-4 text-sm text-white disabled:opacity-50">{busy ? "იშლება…" : "წაშლა"}</button></div>
        {failed && <p className="text-sm text-red-600">{failed}</p>}
      </form>
    </div>
  );
}
