"use client";
import { useOptimistic, useState, useTransition } from "react";
import { deleteTask, toggleTask } from "@/lib/actions/planning";
import type { Task } from "@/lib/types";
import { isoDay } from "@/lib/util";

const PR: Record<string, string> = { high: "bg-red-100 text-red-700", medium: "bg-amber-100 text-amber-700", low: "bg-stone-100 text-stone-600" };
const PRL: Record<string, string> = { high: "მაღალი", medium: "საშუალო", low: "დაბალი" };

export default function TaskList({ tasks }: { tasks: Task[] }) {
  const [, start] = useTransition();
  const [show, setShow] = useState<"open" | "all">("open");
  const [list, setDone] = useOptimistic(tasks, (s, m: { id: number; done: boolean }) => s.map((t) => (t.id === m.id ? { ...t, done: m.done } : t)));
  const today = isoDay();
  const vis = list.filter((t) => show === "all" || !t.done);
  return (
    <div className="card p-0">
      <div className="flex gap-2 border-b border-stone-200 p-3 text-sm">
        <button onClick={() => setShow("open")} className={show === "open" ? "font-semibold text-rose-brand" : "text-stone-500"}>შესასრულებელი</button>
        <button onClick={() => setShow("all")} className={show === "all" ? "font-semibold text-rose-brand" : "text-stone-500"}>ყველა</button>
      </div>
      <ul className="divide-y divide-stone-100">
        {vis.map((t) => {
          const overdue = !t.done && t.due_date && t.due_date < today;
          return (
            <li key={t.id} className={`flex items-center gap-3 px-4 py-3 ${overdue ? "bg-red-50/60" : ""}`}>
              <input type="checkbox" className="h-4 w-4 accent-emerald-600" checked={!!t.done} onChange={(e) => start(async () => { setDone({ id: t.id, done: e.target.checked }); await toggleTask(t.id, e.target.checked); })} />
              <div className="flex-1"><p className={t.done ? "text-stone-400 line-through" : ""}>{t.title}</p><p className="text-xs text-stone-500">{t.phase}</p></div>
              <span className={`chip ${PR[t.priority] || PR.medium}`}>{PRL[t.priority] || t.priority}</span>
              <span className={`w-24 text-right text-xs ${overdue ? "font-semibold text-red-600" : "text-stone-500"}`}>{t.due_date || "—"}</span>
              <button onClick={() => start(() => deleteTask(t.id))} className="text-xs text-stone-400 hover:text-red-500">✕</button>
            </li>
          );
        })}
        {vis.length === 0 && <li className="p-8 text-center text-sm text-stone-500">{tasks.length ? "ყველაფერი შესრულებულია 🎉" : "დააჭირეთ „რეკომენდებული დავალებები“-ს დასაწყებად"}</li>}
      </ul>
    </div>
  );
}
