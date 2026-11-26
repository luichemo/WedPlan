import { requireWedding } from "@/lib/auth";
import { db } from "@/lib/db";
import { addTask, loadChecklist } from "@/app/actions/planning";
import TaskList from "./list";

export type Task = { id: number; title: string; phase: string | null; due_date: string | null; priority: string; done: number };

export default async function ChecklistPage() {
  const { w } = await requireWedding();
  const tasks = db.prepare("SELECT * FROM tasks WHERE wedding_id=? ORDER BY done, due_date IS NULL, due_date, id").all(w.id) as Task[];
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
