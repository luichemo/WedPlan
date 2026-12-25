"use client";
import Loading from "@/components/Loading";
import { useQuery } from "@/lib/data";
import { useWedding } from "@/lib/session";
import { tasksOf } from "@/lib/stats";
import { addTask, loadChecklist } from "@/lib/actions/planning";
import TaskList from "./list";

export default function ChecklistPage() {
  const { w } = useWedding();
  const { data: tasks, error } = useQuery(() => tasksOf(w.id));
  if (!tasks) return <Loading error={error} />;
  const done = tasks.filter((t) => t.done).length;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="h1">ჩეკლისტი</h1><p className="text-sm text-stone-600">{done}/{tasks.length} შესრულებული</p></div>
        <form action={loadChecklist}><button className="btn-ghost">✨ რეკომენდებული დავალებები</button></form>
      </div>
      {tasks.length > 0 && <div className="h-2 rounded-full bg-stone-100"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${(done / tasks.length) * 100}%` }} /></div>}
      <form action={addTask} className="card flex flex-wrap gap-2">
        <input name="title" className="input flex-1" placeholder="ახალი დავალება" required />
        <input name="due_date" type="date" className="input w-auto" />
        <select name="priority" defaultValue="medium" className="input w-auto"><option value="high">მაღალი</option><option value="medium">საშუალო</option><option value="low">დაბალი</option></select>
        <button className="btn">დამატება</button>
      </form>
      {!w.date && <p className="text-sm text-amber-700">მიუთითეთ ქორწილის თარიღი პარამეტრებში — რეკომენდებული ვადები მისგან ითვლება.</p>}
      <TaskList tasks={tasks} />
    </div>
  );
}
