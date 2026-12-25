"use client";
import { useOptimistic, useState, useTransition } from "react";
import { X } from "lucide-react";
import { Dot, Tabs, type Tone } from "@/components/Page";
import { deleteTask, toggleTask } from "@/lib/actions/planning";
import type { Task } from "@/lib/types";
import { geDate, isoDay } from "@/lib/util";

const PR: Record<string, [string, Tone]> = { high: ["მაღალი", "print"], medium: ["საშუალო", "wait"], low: ["დაბალი", "quiet"] };

export default function TaskList({ tasks }: { tasks: Task[] }) {
  const [, start] = useTransition();
  const [show, setShow] = useState<"open" | "all">("open");
  const [list, setDone] = useOptimistic(tasks, (s, m: { id: number; done: boolean }) => s.map((t) => (t.id === m.id ? { ...t, done: m.done } : t)));
  const today = isoDay(), year = today.slice(0, 4);
  const vis = list.filter((t) => show === "all" || !t.done);
  return (
    <section className="card overflow-hidden p-0">
      <div className="flex border-b border-line p-3"><Tabs items={[["open", "შესასრულებელი"], ["all", "ყველა"]]} value={show} onChange={setShow} /></div>
      <ul className="divide-y divide-line">
        {vis.map((t) => {
          const overdue = !t.done && t.due_date && t.due_date < today;
          const [label, tone] = PR[t.priority] || PR.medium;
          return (
            <li key={t.id} className="flex items-center gap-3 py-2.5 pl-4 pr-3 text-sm transition-colors hover:bg-page">
              <input type="checkbox" aria-label={t.title} checked={!!t.done} onChange={(e) => start(async () => { setDone({ id: t.id, done: e.target.checked }); await toggleTask(t.id, e.target.checked); })} />
              <div className="min-w-0 flex-1"><p className={t.done ? "text-faint line-through" : ""}>{t.title}</p>{t.phase && <p className="text-[13px] leading-5 text-faint">{t.phase}</p>}</div>
              <span className="flex items-center gap-2 text-[13px] text-soft sm:w-24"><Dot tone={tone} /><span className="max-sm:sr-only">{label}</span></span>
              <span className={`num w-24 text-right text-[13px] leading-5 sm:w-36 ${overdue ? "text-bad" : "text-faint"}`}>{t.due_date ? geDate(t.due_date, !t.due_date.startsWith(year)) : "—"}</span>
              <button onClick={() => start(() => deleteTask(t.id))} title="წაშლა" aria-label={`${t.title}: წაშლა`} className="icon-btn hover:text-bad"><X size={16} strokeWidth={1.5} /></button>
            </li>
          );
        })}
        {vis.length === 0 && <li className="px-4 py-12 text-center text-sm text-soft">{tasks.length ? "ყველაფერი შესრულებულია" : "დასაწყებად დააჭირეთ „რეკომენდებულ დავალებებს“"}</li>}
      </ul>
    </section>
  );
}
