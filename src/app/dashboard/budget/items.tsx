"use client";
import { useTransition } from "react";
import { deleteBudgetItem, updateBudgetItem } from "@/lib/actions/planning";
import type { Item } from "@/lib/types";

export default function Items({ items }: { items: Item[] }) {
  const [, start] = useTransition();
  if (!items.length) return null;
  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full text-sm">
        <thead className="bg-stone-50 text-left text-xs text-stone-500"><tr><th className="p-3">კატეგორია</th><th className="p-3">დასახელება</th><th className="p-3">დაგეგმილი</th><th className="p-3">რეალური</th><th className="p-3">გადახდილი</th><th className="p-3"></th></tr></thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id} className="border-t border-stone-100">
              <td className="p-3 text-stone-500">{i.category}</td>
              <td className="p-3"><input defaultValue={i.title} onBlur={(e) => e.target.value !== i.title && start(() => updateBudgetItem(i.id, { title: e.target.value }))} className="w-full bg-transparent outline-none" />{i.note && <div className="text-xs text-stone-500">{i.note}</div>}</td>
              <td className="p-3"><input type="number" defaultValue={i.planned} onBlur={(e) => Number(e.target.value) !== i.planned && start(() => updateBudgetItem(i.id, { planned: Math.max(0, Number(e.target.value) || 0) }))} className="w-24 rounded border border-transparent bg-transparent px-1 outline-none hover:border-stone-200" /></td>
              <td className="p-3"><input type="number" defaultValue={i.actual} onBlur={(e) => Number(e.target.value) !== i.actual && start(() => updateBudgetItem(i.id, { actual: Math.max(0, Number(e.target.value) || 0) }))} className="w-24 rounded border border-transparent bg-transparent px-1 outline-none hover:border-stone-200" /></td>
              <td className="p-3"><input type="checkbox" defaultChecked={!!i.paid} onChange={(e) => start(() => updateBudgetItem(i.id, { paid: e.target.checked }))} /></td>
              <td className="p-3 text-right"><button onClick={() => confirm("წავშალოთ?") && start(() => deleteBudgetItem(i.id))} className="text-xs text-red-500">წაშლა</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
