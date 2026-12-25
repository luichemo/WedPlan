"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Loading from "@/components/Loading";
import { Head } from "@/components/Page";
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
    <div className="space-y-6">
      <Head title="პარამეტრები" />
      <div className="max-w-3xl divide-y divide-line rounded-2xl border border-line bg-surface">
        <Row title="პარტნიორის წვდომა" text="მოიწვიეთ პარტნიორი ან ოჯახის წევრი. დარეგისტრირდება ამ ელფოსტით და იმავე დაფას ნახავს.">
          <Members members={members} invites={invites.map((i) => i.email)} me={user.id} />
          <form action={invitePartner} className="mt-4 flex gap-2"><input name="email" type="email" required className="input" placeholder="partner@mail.com" aria-label="ელფოსტა" /><button className="btn">მოწვევა</button></form>
          <p className="mt-3 text-[13px] leading-5 text-faint">წერილი ავტომატურად არ იგზავნება. გაუზიარეთ ბმული: <span className="break-all text-soft">{baseUrl()}/register/</span></p>
        </Row>
        <Row title="ღონისძიების დეტალები" text="სახელები, თარიღი, ლოკაცია და პასუხის ვადა">
          <Link href="/dashboard/invitation" className="link text-sm">შეცვლა მოსაწვევის გვერდზე</Link>
        </Row>
        <Row title="ანგარიშის წაშლა" text={`წაიშლება ანგარიში${owner ? ", ქორწილი, სტუმრები და მოსაწვევი" : ""}. ქმედება შეუქცევადია.`}>
          <form action={remove}>
            <label className="label" htmlFor="confirm">დასადასტურებლად ჩაწერეთ „წაშლა“</label>
            <div className="flex gap-2"><input id="confirm" name="confirm" autoComplete="off" className="input" /><button disabled={busy} className="btn-ghost border-bad/40 text-bad hover:bg-bad/5">{busy ? "იშლება…" : "წაშლა"}</button></div>
            {failed && <p role="alert" className="mt-2 text-sm text-bad">{failed}</p>}
          </form>
        </Row>
      </div>
    </div>
  );
}

function Row({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 p-5 md:grid-cols-[240px_minmax(0,1fr)] md:gap-8 md:p-6">
      <div><h2 className="h2">{title}</h2><p className="mt-1 text-[13px] leading-5 text-soft">{text}</p></div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
