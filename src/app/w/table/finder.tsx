"use client";
import { useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import Loading from "@/components/Loading";
import { findTable } from "@/lib/actions/public";
import { useQuery } from "@/lib/data";
import { rpc } from "@/lib/supabase";

export default function TableFinder() {
  const slug = useSearchParams().get("s") || "";
  const { data, error } = useQuery(async () => ({ couple: await rpc<{ names: string } | null>("get_couple", { p_slug: slug }) }), [slug]);
  const [failed, setFailed] = useState("");
  const [q, setQ] = useState(""); const [res, setRes] = useState<{ name: string; tname: string }[] | null>(null); const [p, start] = useTransition();
  if (!data) return <Loading error={error} />;
  if (!data.couple) return <div className="grid min-h-screen place-items-center p-6 text-center">გვერდი ვერ მოიძებნა. გადაამოწმეთ ბმული.</div>;
  return (
    <div className="mx-auto max-w-sm p-6 pt-16 text-center">
      <p className="font-serif text-2xl">{data.couple.names}</p>
      <h1 className="mt-6 text-lg">იპოვეთ თქვენი მაგიდა 🪑</h1>
      <form onSubmit={(e) => { e.preventDefault(); start(async () => { try { setFailed(""); setRes(await findTable(slug, q)); } catch (x) { setFailed((x as Error).message); } }); }} className="mt-4 flex gap-2">
        <input className="input" placeholder="თქვენი სახელი ან გვარი" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
        <button className="btn" disabled={p}>ძებნა</button>
      </form>
      {failed && <p className="mt-4 text-sm text-red-600">{failed}</p>}
      {res && (res.length ? <ul className="mt-6 space-y-2">{res.map((r, i) => <li key={i} className="card flex justify-between"><span>{r.name}</span><b>{r.tname}</b></li>)}</ul> : <p className="mt-6 text-stone-500">ვერ მოიძებნა. მიმართეთ მასპინძლებს.</p>)}
    </div>
  );
}
