"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { actionWedding } from "@/lib/auth";
import { CHECKLIST_TEMPLATE, dueFrom } from "@/lib/content";

const done = () => revalidatePath("/dashboard", "layout");
const num = (v: FormDataEntryValue | null) => Math.max(0, Number(String(v || "0").replace(",", ".")) || 0);

export async function setBudgetTotal(f: FormData) {
  const { w } = await actionWedding();
  db.prepare("UPDATE weddings SET budget_total=? WHERE id=?").run(num(f.get("total")), w.id);
  done();
}
export async function addBudgetItem(f: FormData) {
  const { w } = await actionWedding();
  const title = String(f.get("title") || "").trim();
  if (!title) return;
  db.prepare("INSERT INTO budget_items(wedding_id,category,title,planned,actual,paid,note) VALUES(?,?,?,?,?,?,?)")
    .run(w.id, String(f.get("category") || "სხვა"), title, num(f.get("planned")), num(f.get("actual")), f.get("paid") ? 1 : 0, String(f.get("note") || "") || null);
  done();
}
export async function updateBudgetItem(id: number, field: "planned" | "actual" | "paid" | "title", value: string | number) {
  const { w } = await actionWedding();
  if (!["planned", "actual", "paid", "title"].includes(field)) return;
  const v = field === "title" ? String(value) : Math.max(0, Number(value) || 0);
  db.prepare(`UPDATE budget_items SET ${field}=? WHERE id=? AND wedding_id=?`).run(v, id, w.id);
  done();
}
export async function deleteBudgetItem(id: number) {
  const { w } = await actionWedding();
  db.prepare("DELETE FROM budget_items WHERE id=? AND wedding_id=?").run(id, w.id);
  done();
}

export async function loadChecklist() {
  const { w } = await actionWedding();
  const existing = new Set((db.prepare("SELECT title FROM tasks WHERE wedding_id=?").all(w.id) as { title: string }[]).map((t) => t.title));
  const ins = db.prepare("INSERT INTO tasks(wedding_id,title,phase,due_date,priority) VALUES(?,?,?,?,?)");
  db.transaction(() => {
    for (const t of CHECKLIST_TEMPLATE) if (!existing.has(t.title))
      ins.run(w.id, t.title, t.months >= 1 ? `${t.months} თვით ადრე` : "ბოლო კვირები", dueFrom(w.date, t.months), t.priority);
  })();
  done();
}
export async function addTask(f: FormData) {
  const { w } = await actionWedding();
  const title = String(f.get("title") || "").trim();
  if (!title) return;
  db.prepare("INSERT INTO tasks(wedding_id,title,phase,due_date,priority) VALUES(?,?,?,?,?)")
    .run(w.id, title, "საკუთარი", String(f.get("due_date") || "") || null, String(f.get("priority") || "medium"));
  done();
}
export async function toggleTask(id: number, d: boolean) {
  const { w } = await actionWedding();
  db.prepare("UPDATE tasks SET done=? WHERE id=? AND wedding_id=?").run(d ? 1 : 0, id, w.id);
  done();
}
export async function deleteTask(id: number) {
  const { w } = await actionWedding();
  db.prepare("DELETE FROM tasks WHERE id=? AND wedding_id=?").run(id, w.id);
  done();
}
