import { must, sb } from "@/lib/supabase";
import { mutate } from "@/lib/data";
import { wedding } from "@/lib/session";
import { CHECKLIST_TEMPLATE, dueFrom } from "@/lib/content";
import type { Item } from "@/lib/types";

const num = (v: unknown) => Math.max(0, Number(String(v || "0").replace(",", ".")) || 0);
const text = (f: FormData, k: string) => String(f.get(k) || "").trim();

export const setBudgetTotal = (f: FormData) => mutate(() => must(sb.from("weddings").update({ budget_total: num(f.get("total")) }).eq("id", wedding().id)));
export const addBudgetItem = (f: FormData) => mutate(async () => {
  const title = text(f, "title");
  if (title) await must(sb.from("budget_items").insert({
    wedding_id: wedding().id, category: text(f, "category") || "სხვა", title, planned: num(f.get("planned")), actual: num(f.get("actual")), paid: !!f.get("paid"), note: text(f, "note") || null,
  }));
});
export const updateBudgetItem = (id: number, patch: Partial<Pick<Item, "planned" | "actual" | "paid" | "title" | "note">>) =>
  mutate(() => must(sb.from("budget_items").update(patch).eq("id", id)));
export const deleteBudgetItem = (id: number) => mutate(() => must(sb.from("budget_items").delete().eq("id", id)));

export const loadChecklist = () => mutate(async () => {
  const w = wedding();
  const have = new Set((await must(sb.from("tasks").select("title").eq("wedding_id", w.id))).map((t) => t.title));
  const rows = CHECKLIST_TEMPLATE.filter((t) => !have.has(t.title)).map((t) => ({
    wedding_id: w.id, title: t.title, phase: t.months >= 1 ? `${t.months} თვით ადრე` : "ბოლო კვირები", due_date: dueFrom(w.date, t.months), priority: t.priority,
  }));
  if (rows.length) await must(sb.from("tasks").insert(rows));
});
export const addTask = (f: FormData) => mutate(async () => {
  const title = text(f, "title");
  if (title) await must(sb.from("tasks").insert({ wedding_id: wedding().id, title, phase: "საკუთარი", due_date: text(f, "due_date") || null, priority: text(f, "priority") || "medium" }));
});
export const toggleTask = (id: number, done: boolean) => mutate(() => must(sb.from("tasks").update({ done }).eq("id", id)));
export const deleteTask = (id: number) => mutate(() => must(sb.from("tasks").delete().eq("id", id)));
