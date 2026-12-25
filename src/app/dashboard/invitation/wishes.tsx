"use client";
import { useTransition } from "react";
import { moderateWish } from "@/lib/actions/invitation";

export default function Wishes({ wishes }: { wishes: { id: number; name: string; message: string; hidden: boolean }[] }) {
  const [, start] = useTransition();
  return (
    <section className="card">
      <h2 className="h2">მილოცვები <span className="num font-normal text-faint">{wishes.length}</span></h2>
      {wishes.length === 0 ? <p className="mt-2 text-sm text-soft">ჯერ მილოცვები არ არის</p> : (
        <ul className="mt-2 divide-y divide-line text-sm">{wishes.map((x) => (
          <li key={x.id} className="flex items-start gap-4 py-3">
            <div className={`min-w-0 flex-1 leading-6 ${x.hidden ? "text-faint" : ""}`}><p className="font-medium">{x.name}</p><p className={x.hidden ? "" : "text-soft"}>{x.message}</p></div>
            <button onClick={() => start(() => moderateWish(x.id, !x.hidden))} className="btn-ghost btn-sm">{x.hidden ? "გამოჩენა" : "დამალვა"}</button>
          </li>
        ))}</ul>
      )}
    </section>
  );
}
