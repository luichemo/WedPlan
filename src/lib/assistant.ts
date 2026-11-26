import Anthropic from "@anthropic-ai/sdk";
import { db } from "./db";
import type { Wedding } from "./auth";
import { weddingStats, guestsOf } from "./stats";
import { geDate, money } from "./util";

export type Msg = { role: "user" | "assistant"; content: string };

function snapshot(w: Wedding) {
  const s = weddingStats(w.id, w.date, w.budget_total);
  const pendingNames = guestsOf(w.id).filter((g) => g.rsvp === "pending").slice(0, 40).map((g) => g.name);
  const tasks = db.prepare("SELECT title, due_date, priority FROM tasks WHERE wedding_id=? AND done=0 ORDER BY due_date LIMIT 15").all(w.id) as { title: string; due_date: string; priority: string }[];
  const unpaid = db.prepare("SELECT category, title, actual, planned FROM budget_items WHERE wedding_id=? AND paid=0 ORDER BY actual DESC LIMIT 15").all(w.id) as { category: string; title: string; actual: number; planned: number }[];
  return { s, pendingNames, tasks, unpaid };
}

const PAGES = `დაფის გვერდები: /dashboard (მიმოხილვა), /dashboard/guests (სტუმრები, RSVP, პერსონალური ბმულები, CSV იმპორტი/ექსპორტი), /dashboard/seating (მაგიდები), /dashboard/budget (ბიუჯეტი), /dashboard/checklist (ჩეკლისტი), /dashboard/invitation (მოსაწვევის რედაქტორი და გამოქვეყნება), /dashboard/telegram (Telegram შეტყობინებები სტუმრებს), /dashboard/photos (სტუმრების ფოტოები QR-ით), /dashboard/settings (პარტნიორის მოწვევა).`;

export async function ask(w: Wedding, history: Msg[]): Promise<string> {
  const { s, pendingNames, tasks, unpaid } = snapshot(w);
  const data = `ქორწილი: ${w.partner1} & ${w.partner2}, ${geDate(w.date)} ${w.time || ""}, ${w.venue || "ლოკაცია არ არის მითითებული"}. დარჩა ${s.days ?? "?"} დღე.
სტუმრები: ჩანაწერი ${s.guests}, მოწვეული ადამიანი ${s.invited}; მოდის ${s.yes} (სულ ${s.people} ადამიანი), ვერ მოდის ${s.no}, არ იცის ${s.maybe}, უპასუხო ${s.pending}. Telegram-ზე მიბმული ${s.telegram}.
უპასუხოები: ${pendingNames.join(", ") || "არავინ"}.
მაგიდები: ${s.tables.n} მაგიდა, ${s.tables.cap} ადგილი; დასმული ${s.tables.seated}, დაუსმელი ${s.tables.unseated}.
ბიუჯეტი: სავარაუდო ${money(s.budget.total)}, დაგეგმილი ${money(s.budget.planned)}, ხარჯი ${money(s.budget.actual)}, გადახდილი ${money(s.budget.paid)}, დარჩენილი ${money(s.budget.left)}.
გადაუხდელი: ${unpaid.map((u) => `${u.title} (${u.category}) ${money(u.actual || u.planned)}`).join("; ") || "არაფერი"}.
ჩეკლისტი: ${s.tasks.done}/${s.tasks.total} შესრულებული, ვადაგადაცილებული ${s.tasks.overdue}. მომდევნო: ${tasks.map((t) => `${t.title} (${t.due_date})`).join("; ") || "არაფერი"}.`;

  if (!process.env.ANTHROPIC_API_KEY) return fallback(history.at(-1)?.content || "", s, pendingNames, tasks, unpaid);

  const client = new Anthropic();
  const res = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-4-5",
    max_tokens: 800,
    system: `შენ ხარ ქორწილის დაგეგმვის ასისტენტი. უპასუხე ქართულად, მოკლედ და კონკრეტულად, მხოლოდ ქვემოთ მოცემული მონაცემების საფუძველზე. მონაცემებს ვერ ცვლი — თუ რამე უნდა შეიცვალოს, უთხარი რომელ გვერდზე გააკეთოს.\n${PAGES}\n\nმიმდინარე მონაცემები:\n${data}`,
    messages: history.slice(-12),
  });
  return res.content.map((c) => (c.type === "text" ? c.text : "")).join("").trim();
}

function fallback(q: string, s: ReturnType<typeof weddingStats>, pending: string[], tasks: { title: string; due_date: string }[], unpaid: { title: string; actual: number; planned: number }[]) {
  const t = q.toLowerCase();
  if (/დაადასტურ|მოდის|rsvp|სტუმ|პასუხ|მოვა/.test(t)) return `დადასტურებულია ${s.yes} პასუხი (${s.people} ადამიანი), ვერ მოდის ${s.no}, უპასუხოა ${s.pending}.${pending.length ? `\nუპასუხოები: ${pending.slice(0, 15).join(", ")}` : ""}\nშეხსენება შეგიძლიათ Telegram-ით გაუგზავნოთ: /dashboard/telegram`;
  if (/ბიუჯ|გადასახ|ფულ|ხარჯ/.test(t)) return `ბიუჯეტი ${money(s.budget.total)}, დახარჯული ${money(s.budget.actual)}, დარჩენილი ${money(s.budget.left)}.${unpaid.length ? `\nგადაუხდელი: ${unpaid.slice(0, 8).map((u) => `${u.title} — ${money(u.actual || u.planned)}`).join(", ")}` : ""}`;
  if (/ჩეკ|დავალ|გასაკეთ/.test(t)) return `შესრულებულია ${s.tasks.done}/${s.tasks.total}, ვადაგადაცილებული ${s.tasks.overdue}.${tasks.length ? `\nმომდევნო: ${tasks.slice(0, 6).map((x) => `${x.title} (${x.due_date})`).join(", ")}` : ""}`;
  if (/მაგიდ|დასმ/.test(t)) return `${s.tables.n} მაგიდა, ${s.tables.cap} ადგილი. დასმულია ${s.tables.seated}, დაუსმელია ${s.tables.unseated}. გადადით: /dashboard/seating`;
  return `ქორწილამდე ${s.days ?? "?"} დღეა. მოდის ${s.yes}, უპასუხო ${s.pending}; ბიუჯეტიდან დარჩა ${money(s.budget.left)}; ჩეკლისტი ${s.tasks.done}/${s.tasks.total}.\n(სრული AI პასუხებისთვის დააყენეთ ANTHROPIC_API_KEY.)`;
}
