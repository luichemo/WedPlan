"use client";
import { ListPlus } from "lucide-react";
import Loading from "@/components/Loading";
import { Head } from "@/components/Page";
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
    <div className="space-y-6">
      <Head title="ჩეკლისტი" sub={`${done}/${tasks.length} შესრულებული`}>
        <form action={loadChecklist}><button className="btn-ghost"><ListPlus size={16} strokeWidth={1.5} />რეკომენდებული დავალებები</button></form>
      </Head>
      {tasks.length > 0 && <div className="h-1.5 rounded-sm bg-ink/10"><div className="h-1.5 rounded-sm bg-print" style={{ width: `${(done / tasks.length) * 100}%` }} /></div>}
      <form action={addTask} className="card grid grid-cols-2 gap-3 p-4 md:flex">
        <input name="title" className="input col-span-2 md:flex-1" placeholder="ახალი დავალება" aria-label="ახალი დავალება" required />
        <input name="due_date" type="date" aria-label="ვადა" className="input md:w-40" />
        <select name="priority" aria-label="პრიორიტეტი" defaultValue="medium" className="input md:w-36"><option value="high">მაღალი</option><option value="medium">საშუალო</option><option value="low">დაბალი</option></select>
        <button className="btn max-md:col-span-2">დამატება</button>
      </form>
      {!w.date && <p className="note">მიუთითეთ ქორწილის თარიღი მოსაწვევის გვერდზე. რეკომენდებული ვადები მისგან ითვლება.</p>}
      <TaskList tasks={tasks} />
    </div>
  );
}
