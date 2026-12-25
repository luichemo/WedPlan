"use client";
import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteBudgetItem, updateBudgetItem } from "@/lib/actions/planning";
import type { Item } from "@/lib/types";

const quiet = "h-8 rounded-lg border border-transparent bg-transparent px-2 transition-colors hover:border-edge focus:border-print focus:outline-none";
const figure = `${quiet} w-24 text-right [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none`;

export default function Items({ items }: { items: Item[] }) {
  const [, start] = useTransition();
  if (!items.length) return null;
  return (
    <section className="card relative overflow-x-auto p-0">
      <table className="w-full min-w-[680px] text-sm">
        <thead className="border-b border-line"><tr><th className="th">დასახელება</th><th className="th">კატეგორია</th><th className="th pr-6 text-right">დაგეგმილი</th><th className="th pr-6 text-right">რეალური</th><th className="th text-center">გადახდილი</th><th className="th"><span className="sr-only">წაშლა</span></th></tr></thead>
        <tbody className="divide-y divide-line">
          {items.map((i) => (
            <tr key={i.id} className="transition-colors hover:bg-page">
              <td className="px-2 py-2"><input defaultValue={i.title} aria-label="დასახელება" onBlur={(e) => e.target.value !== i.title && start(() => updateBudgetItem(i.id, { title: e.target.value }))} className={`${quiet} w-full font-medium`} />
                <input defaultValue={i.note || ""} placeholder="შენიშვნა ან მომწოდებელი" aria-label={`${i.title}: შენიშვნა`} onBlur={(e) => e.target.value.trim() !== (i.note || "") && start(() => updateBudgetItem(i.id, { note: e.target.value.trim() || null }))} className={`${quiet} w-full text-[13px] text-soft`} /></td>
              <td className="px-4 py-2 text-soft">{i.category}</td>
              <td className="px-4 py-2 text-right"><input type="number" aria-label="დაგეგმილი" defaultValue={i.planned} onBlur={(e) => Number(e.target.value) !== i.planned && start(() => updateBudgetItem(i.id, { planned: Math.max(0, Number(e.target.value) || 0) }))} className={`${figure} text-soft`} /></td>
              <td className="px-4 py-2 text-right"><input type="number" aria-label="რეალური" defaultValue={i.actual} onBlur={(e) => Number(e.target.value) !== i.actual && start(() => updateBudgetItem(i.id, { actual: Math.max(0, Number(e.target.value) || 0) }))} className={figure} /></td>
              <td className="px-4 py-2 text-center"><input type="checkbox" aria-label="გადახდილი" defaultChecked={!!i.paid} onChange={(e) => start(() => updateBudgetItem(i.id, { paid: e.target.checked }))} className="align-middle" /></td>
              <td className="px-3 py-2 text-right"><button onClick={() => confirm("წავშალოთ?") && start(() => deleteBudgetItem(i.id))} title="წაშლა" aria-label={`${i.title}: წაშლა`} className="icon-btn align-middle hover:text-bad"><Trash2 size={16} strokeWidth={1.5} /></button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
