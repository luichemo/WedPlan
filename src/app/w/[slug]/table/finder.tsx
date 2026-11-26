"use client";
import { useState, useTransition } from "react";
import { findTable } from "@/app/actions/public";

export default function TableFinder({ slug, names }: { slug: string; names: string }) {
  const [q, setQ] = useState(""); const [res, setRes] = useState<{ name: string; tname: string }[] | null>(null); const [p, start] = useTransition();
  return (
    <div className="mx-auto max-w-sm p-6 pt-16 text-center">
      <p className="font-serif text-2xl">{names}</p>
      <h1 className="mt-6 text-lg">იპოვეთ თქვენი მაგიდა 🪑</h1>
      <form onSubmit={(e) => { e.preventDefault(); start(async () => setRes(await findTable(slug, q))); }} className="mt-4 flex gap-2">
        <input className="input" placeholder="თქვენი სახელი ან გვარი" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
        <button className="btn" disabled={p}>ძებნა</button>
      </form>
      {res && (res.length ? <ul className="mt-6 space-y-2">{res.map((r, i) => <li key={i} className="card flex justify-between"><span>{r.name}</span><b>{r.tname}</b></li>)}</ul> : <p className="mt-6 text-stone-500">ვერ მოიძებნა. მიმართეთ მასპინძლებს.</p>)}
    </div>
  );
}
