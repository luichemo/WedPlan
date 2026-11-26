"use client";
import { useTransition } from "react";
import { moderateWish } from "@/app/actions/invitation";

export default function Wishes({ wishes }: { wishes: { id: number; name: string; message: string; hidden: number; created_at: string }[] }) {
  const [, start] = useTransition();
  return (
    <div className="card">
      <h2 className="font-semibold">მილოცვები ({wishes.length})</h2>
      {wishes.length === 0 ? <p className="mt-2 text-sm text-stone-500">ჯერ მილოცვები არ არის</p> : (
        <ul className="mt-3 divide-y divide-stone-100 text-sm">{wishes.map((x) => (
          <li key={x.id} className={`flex gap-3 py-2 ${x.hidden ? "opacity-50" : ""}`}>
            <div className="flex-1"><p className="font-medium">{x.name}</p><p className="text-stone-700">{x.message}</p></div>
            <button onClick={() => start(() => moderateWish(x.id, !x.hidden))} className="text-xs text-stone-500 hover:underline">{x.hidden ? "გამოჩენა" : "დამალვა"}</button>
          </li>
        ))}</ul>
      )}
    </div>
  );
}
