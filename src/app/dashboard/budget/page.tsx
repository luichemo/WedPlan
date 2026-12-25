"use client";
import { Download } from "lucide-react";
import Loading from "@/components/Loading";
import { Figures, Head } from "@/components/Page";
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
  const whole = Math.max(w.budget_total, actual, 1);
  const parts = [["გადახდილი", paid, "bg-print"], ["გადასახდელი", actual - paid, "bg-print/35"], ["დარჩენილი", Math.max(0, left), "bg-ink/10"]] as const;
  return (
    <div className="space-y-6">
      <Head title="ბიუჯეტი">
        <div className="flex flex-wrap items-end gap-3">
          <form action={setBudgetTotal} className="flex items-end gap-3"><div><label className="label" htmlFor="total">სავარაუდო ბიუჯეტი (₾)</label><input id="total" name="total" type="number" min="0" defaultValue={w.budget_total || ""} className="input w-40" /></div><button className="btn-ghost">შენახვა</button></form>
          <button onClick={() => exportCSV(items)} className="btn-ghost"><Download size={16} strokeWidth={1.5} />CSV</button>
        </div>
      </Head>
      <Figures items={[{ label: "ბიუჯეტი", value: money(w.budget_total) }, { label: "დაგეგმილი", value: money(planned) }, { label: "დახარჯული", value: money(actual) }, { label: "გადახდილი", value: money(paid) }]} />
      <section className="card">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"><h2 className="h2">სად არის თანხა</h2>
          <p className={`num text-sm ${left < 0 ? "text-bad" : "text-soft"}`}>{left < 0 ? `ბიუჯეტს გადაცდით ${money(-left)}-ით` : `დარჩენილი ${money(left)}`}</p></div>
        <div className="mt-4 flex h-6 gap-0.5 overflow-hidden rounded-md bg-raised">{parts.map(([l, v, c]) => <div key={l} className={c} style={{ width: `${(v / whole) * 100}%` }} />)}</div>
        <ul className="num mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[13px] text-soft">{parts.map(([l, v, c]) => <li key={l} className="flex items-center gap-2"><i className={`size-2 rounded-full ${c}`} />{l} <span className="text-ink">{money(v)}</span></li>)}</ul>
      </section>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
        <form action={addBudgetItem} className="card space-y-3">
          <h2 className="h2">ხარჯის დამატება</h2>
          <select name="category" aria-label="კატეგორია" className="input">{BUDGET_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <input name="title" className="input" placeholder="დასახელება, მაგ. ფოტოგრაფი" aria-label="დასახელება" required />
          <div className="grid grid-cols-2 gap-3"><input name="planned" type="number" min="0" className="input" placeholder="დაგეგმილი ₾" aria-label="დაგეგმილი" /><input name="actual" type="number" min="0" className="input" placeholder="რეალური ₾" aria-label="რეალური" /></div>
          <input name="note" className="input" placeholder="შენიშვნა ან მომწოდებელი" aria-label="შენიშვნა" />
          <label className="check h-8"><input type="checkbox" name="paid" />გადახდილია</label>
          <button className="btn w-full">დამატება</button>
        </form>
        <section className="card">
          <h2 className="h2">კატეგორიების მიხედვით</h2>
          {byCat.length === 0 ? <p className="mt-2 text-sm text-soft">ხარჯები ჯერ არ არის</p> : (
            <ul className="mt-4 space-y-3.5">{byCat.map(({ c, v }, i) => (
              <li key={c} className="text-sm"><div className="flex justify-between gap-4"><span>{c}</span><span className="num text-soft">{money(v)}</span></div>
                <div className="mt-1.5 h-1.5 rounded-sm bg-raised"><div className={`h-1.5 rounded-sm ${i === 0 ? "bg-print" : "bg-ink/25"}`} style={{ width: `${(v / max) * 100}%` }} /></div></li>
            ))}</ul>
          )}
        </section>
      </div>
      <Items items={items} />
    </div>
  );
}
