import { callFunction } from "./supabase";
import { loadAll, weddingStats } from "./stats";
import { geDate, money } from "./util";
import type { Wedding } from "./types";

export type Msg = { role: "user" | "assistant"; content: string };
type Answer = { ai: boolean; text?: string; error?: string };
const DOWN = "ასისტენტი დროებით მიუწვდომელია. სცადეთ მოგვიანებით.";

/** false = no API key, so only the simple built-in answers are available. */
export const assistantReady = () => callFunction<Answer>("assistant", { action: "status" }).then((r) => r.ai, () => false);

const PAGES = `დაფის გვერდები: /dashboard (მიმოხილვა), /dashboard/guests (სტუმრები, RSVP, პერსონალური ბმულები, CSV იმპორტი/ექსპორტი), /dashboard/seating (მაგიდები), /dashboard/budget (ბიუჯეტი), /dashboard/checklist (ჩეკლისტი), /dashboard/invitation (მოსაწვევის რედაქტორი და გამოქვეყნება), /dashboard/telegram (Telegram შეტყობინებები სტუმრებს), /dashboard/photos (სტუმრების ფოტოები QR-ით), /dashboard/settings (პარტნიორის მოწვევა).`;

export async function ask(w: Wedding, history: Msg[]): Promise<string> {
  try {
    const all = await loadAll(w);
    const s = weddingStats(w, all);
    const pendingNames = all.guests.filter((g) => g.rsvp === "pending").slice(0, 40).map((g) => g.name);
    const tasks = all.tasks.filter((t) => !t.done).slice(0, 15);
    const unpaid = all.items.filter((i) => !i.paid).sort((a, b) => b.actual - a.actual).slice(0, 15);
    const data = `ქორწილი: ${w.partner1} & ${w.partner2}, ${geDate(w.date)} ${w.time || ""}, ${w.venue || "ლოკაცია არ არის მითითებული"}. დარჩა ${s.days ?? "?"} დღე.
სტუმრები: ჩანაწერი ${s.guests}, მოწვეული ადამიანი ${s.invited}; მოდის ${s.yes} (სულ ${s.people} ადამიანი), ვერ მოდის ${s.no}, არ იცის ${s.maybe}, უპასუხო ${s.pending}. Telegram-ზე მიბმული ${s.telegram}.
უპასუხოები: ${pendingNames.join(", ") || "არავინ"}.
მაგიდები: ${s.tables.n} მაგიდა, ${s.tables.cap} ადგილი; დასმული ${s.tables.seated}, დაუსმელი ${s.tables.unseated}.
ბიუჯეტი: სავარაუდო ${money(s.budget.total)}, დაგეგმილი ${money(s.budget.planned)}, ხარჯი ${money(s.budget.actual)}, გადახდილი ${money(s.budget.paid)}, დარჩენილი ${money(s.budget.left)}.
გადაუხდელი: ${unpaid.map((u) => `${u.title} (${u.category}) ${money(u.actual || u.planned)}`).join("; ") || "არაფერი"}.
ჩეკლისტი: ${s.tasks.done}/${s.tasks.total} შესრულებული, ვადაგადაცილებული ${s.tasks.overdue}. მომდევნო: ${tasks.map((t) => `${t.title} (${t.due_date || "უვადო"})`).join("; ") || "არაფერი"}.`;
    const simple = () => fallback(history.at(-1)?.content || "", s, pendingNames, tasks, unpaid);
    const r = await callFunction<Answer>("assistant", { data: `${PAGES}\n\nმიმდინარე მონაცემები:\n${data}`, messages: history.slice(-12) }).catch(() => null);
    if (!r?.ai) return simple();
    return r.text || DOWN;
  } catch { return DOWN; }
}

function fallback(q: string, s: ReturnType<typeof weddingStats>, pending: string[], tasks: { title: string; due_date: string | null }[], unpaid: { title: string; actual: number; planned: number }[]) {
  const t = q.toLowerCase();
  if (/დაადასტურ|მოდის|rsvp|სტუმ|პასუხ|მოვა/.test(t)) return `დადასტურებულია ${s.yes} პასუხი (${s.people} ადამიანი), ვერ მოდის ${s.no}, უპასუხოა ${s.pending}.${pending.length ? `\nუპასუხოები: ${pending.slice(0, 15).join(", ")}` : ""}\nშეხსენება შეგიძლიათ Telegram-ით გაუგზავნოთ: /dashboard/telegram`;
  if (/ბიუჯ|გადასახ|ფულ|ხარჯ/.test(t)) return `ბიუჯეტი ${money(s.budget.total)}, დახარჯული ${money(s.budget.actual)}, დარჩენილი ${money(s.budget.left)}.${unpaid.length ? `\nგადაუხდელი: ${unpaid.slice(0, 8).map((u) => `${u.title} — ${money(u.actual || u.planned)}`).join(", ")}` : ""}`;
  if (/ჩეკ|დავალ|გასაკეთ/.test(t)) return `შესრულებულია ${s.tasks.done}/${s.tasks.total}, ვადაგადაცილებული ${s.tasks.overdue}.${tasks.length ? `\nმომდევნო: ${tasks.slice(0, 6).map((x) => `${x.title} (${x.due_date || "უვადო"})`).join(", ")}` : ""}`;
  if (/მაგიდ|დასმ/.test(t)) return `${s.tables.n} მაგიდა, ${s.tables.cap} ადგილი. დასმულია ${s.tables.seated}, დაუსმელია ${s.tables.unseated}. გადადით: /dashboard/seating`;
  return `ქორწილამდე ${s.days ?? "?"} დღეა. მოდის ${s.yes}, უპასუხო ${s.pending}; ბიუჯეტიდან დარჩა ${money(s.budget.left)}; ჩეკლისტი ${s.tasks.done}/${s.tasks.total}.\n(სრული AI პასუხებისთვის დააყენეთ ANTHROPIC_API_KEY.)`;
}
