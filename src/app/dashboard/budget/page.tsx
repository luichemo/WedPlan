"use client";
import Loading from "@/components/Loading";
import { useQuery } from "@/lib/data";
import { useWedding } from "@/lib/session";
import { itemsOf } from "@/lib/stats";
import { money, saveCSV } from "@/lib/util";
import { BUDGET_CATEGORIES } from "@/lib/content";
import { addBudgetItem, setBudgetTotal } from "@/lib/actions/planning";
import type { Item } from "@/lib/types";
import Items from "./items";

const exportCSV = (items: Item[]) => saveCSV("budget.csv", [["კატეგორია", "დასახელება", "დაგეგმილი", "რეალური", "გადახდილი", "შენიშვნა"],
  ...items.map((i) => [i.category, i.title, i.planned, i.actual, i.paid ? "კი" : "არა", i.note])]);

export default function BudgetPage() {
  const { w } = useWedding();
  const { data: items, error } = useQuery(() => itemsOf(w.id));
  if (!items) return <Loading error={error} />;
  const planned = items.reduce((a, i) => a + i.planned, 0), actual = items.reduce((a, i) => a + i.actual, 0), paid = items.reduce((a, i) => a + (i.paid ? i.actual : 0), 0);
  const left = w.budget_total - actual;
  const byCat = BUDGET_CATEGORIES.map((c) => ({ c, v: items.filter((i) => i.category === c).reduce((a, i) => a + (i.actual || i.planned), 0) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const max = Math.max(1, ...byCat.map((x) => x.v));
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="h1">ბიუჯეტი</h1>
        <div className="flex gap-2">
          <form action={setBudgetTotal} className="flex items-end gap-2"><div><label className="label">სავარაუდო ბიუჯეტი (₾)</label><input name="total" type="number" min="0" defaultValue={w.budget_total || ""} className="input w-36" /></div><button className="btn-ghost">შენახვა</button></form>
          <button onClick={() => exportCSV(items)} className="btn-ghost self-end">⬇️ CSV</button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["ბიუჯეტი", w.budget_total], ["დაგეგმილი", planned], ["დახარჯული", actual], ["გადახდილი", paid]].map(([l, v]) => (
          <div key={l as string} className="card"><p className="text-xs text-stone-500">{l}</p><p className="mt-1 text-xl font-semibold">{money(v as number)}</p></div>
        ))}
      </div>
      <p className={`text-sm ${left < 0 ? "text-red-600" : "text-stone-600"}`}>{left < 0 ? `ბიუჯეტს გადაცდით ${money(-left)}-ით` : `დარჩენილი: ${money(left)}`} · გადასახდელი: {money(actual - paid)}</p>
      <div className="grid gap-4 lg:grid-cols-3">
        <form action={addBudgetItem} className="card space-y-2">
          <h2 className="font-semibold">ხარჯის დამატება</h2>
          <select name="category" className="input">{BUDGET_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <input name="title" className="input" placeholder="დასახელება (მაგ. ფოტოგრაფი)" required />
          <div className="grid grid-cols-2 gap-2"><input name="planned" type="number" min="0" className="input" placeholder="დაგეგმილი ₾" /><input name="actual" type="number" min="0" className="input" placeholder="რეალური ₾" /></div>
          <input name="note" className="input" placeholder="შენიშვნა / მომწოდებელი" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="paid" /> გადახდილია</label>
          <button className="btn w-full">დამატება</button>
        </form>
        <div className="card lg:col-span-2">
          <h2 className="font-semibold">კატეგორიების მიხედვით</h2>
          {byCat.length === 0 ? <p className="mt-2 text-sm text-stone-500">ხარჯები ჯერ არ არის</p> : (
            <ul className="mt-3 space-y-2">{byCat.map(({ c, v }) => (
              <li key={c} className="text-sm"><div className="flex justify-between"><span>{c}</span><span className="text-stone-600">{money(v)}</span></div>
                <div className="mt-1 h-1.5 rounded-full bg-stone-100"><div className="h-1.5 rounded-full bg-rose-brand" style={{ width: `${(v / max) * 100}%` }} /></div></li>
            ))}</ul>
          )}
        </div>
      </div>
      <Items items={items} />
    </div>
  );
}
