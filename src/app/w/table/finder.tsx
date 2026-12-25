"use client";
import { useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import Loading from "@/components/Loading";
import { Cloth, Medallion, Paper } from "@/components/Print";
import { findTable } from "@/lib/actions/public";
import { useQuery } from "@/lib/data";
import { rpc } from "@/lib/supabase";

export default function TableFinder() {
  const slug = useSearchParams().get("s") || "";
  const { data, error } = useQuery(async () => ({ couple: await rpc<{ names: string } | null>("get_couple", { p_slug: slug }) }), [slug]);
  const [failed, setFailed] = useState("");
  const [q, setQ] = useState(""); const [res, setRes] = useState<{ name: string; tname: string }[] | null>(null); const [p, start] = useTransition();
  if (!data) return <Loading error={error} />;
  const shell = (children: React.ReactNode) => (
    <Cloth className="min-h-svh px-4 py-10 sm:grid sm:place-items-center">
      <Medallion className="absolute left-1/2 top-1/2 -z-10 w-[max(820px,120vmin)] max-w-none -translate-x-1/2 -translate-y-1/2" />
      <Paper className="paper mx-auto w-full max-w-[420px] px-2 py-6 sm:px-6" width={30}>{children}</Paper>
    </Cloth>
  );
  if (!data.couple) return shell(<p className="text-center leading-7">გვერდი ვერ მოიძებნა. გადაამოწმეთ ბმული.</p>);
  return shell(<>
    <p className="text-center font-serif text-[28px] leading-9 text-print">{data.couple.names}</p>
    <h1 className="mt-6 text-lg font-medium leading-7">იპოვეთ თქვენი მაგიდა</h1>
    <form onSubmit={(e) => { e.preventDefault(); start(async () => { try { setFailed(""); setRes(await findTable(slug, q)); } catch (x) { setFailed((x as Error).message); } }); }} className="mt-3 flex gap-2">
      <input className="input h-11 text-base" placeholder="სახელი ან გვარი" aria-label="თქვენი სახელი ან გვარი" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
      <button className="btn h-11" disabled={p}>ძებნა</button>
    </form>
    {failed && <p role="alert" className="mt-4 text-sm text-bad">{failed}</p>}
    {res && (res.length ? <ul className="mt-4 divide-y divide-line border-t border-line">{res.map((r, i) => <li key={i} className="flex items-baseline justify-between gap-4 py-3.5"><span className="text-soft">{r.name}</span><b className="text-right text-lg font-medium text-print">{r.tname}</b></li>)}</ul> : <p className="mt-4 text-sm leading-6 text-soft">ვერ მოიძებნა. მიმართეთ მასპინძლებს.</p>)}
  </>);
}
