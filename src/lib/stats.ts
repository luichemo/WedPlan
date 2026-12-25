import { all, must, sb } from "./supabase";
import { daysUntil, isoDay } from "./util";
import type { GuestRow, Item, SeatTable, Task, Wedding } from "./types";

export const guestsOf = (wid: number) =>
  all<GuestRow>((a, b) => sb.from("guests").select("*").eq("wedding_id", wid).order("id").range(a, b));
export const itemsOf = (wid: number) => must(sb.from("budget_items").select("*").eq("wedding_id", wid).order("id")) as Promise<Item[]>;
export const tablesOf = (wid: number) => must(sb.from("tables").select("id,name,capacity,shape").eq("wedding_id", wid).order("id")) as Promise<SeatTable[]>;
export const tasksOf = (wid: number) =>
  must(sb.from("tasks").select("*").eq("wedding_id", wid).order("done").order("due_date", { nullsFirst: false }).order("id")) as Promise<Task[]>;

/** Seats a guest occupies: confirmed count if answered yes, otherwise invited size. */
export const seatsOf = (g: GuestRow) => (g.rsvp === "yes" && g.rsvp_count ? g.rsvp_count : 1 + (g.plus_ones || 0));

export function guestStats(gs: GuestRow[]) {
  const s = { guests: gs.length, invited: 0, yes: 0, no: 0, maybe: 0, pending: 0, people: 0, telegram: 0, opened: 0 };
  for (const g of gs) {
    s.invited += 1 + (g.plus_ones || 0);
    s[g.rsvp as "yes"]++;
    if (g.rsvp === "yes") s.people += g.rsvp_count || 1;
    if (g.tg_chat_id) s.telegram++;
    if (g.opened_at) s.opened++;
  }
  return s;
}

/** Everything the overview and the assistant need. */
export async function loadAll(w: Wedding) {
  const [guests, items, tasks, tables] = await Promise.all([guestsOf(w.id), itemsOf(w.id), tasksOf(w.id), tablesOf(w.id)]);
  return { guests, items, tasks, tables };
}
export function weddingStats(w: Wedding, d: Awaited<ReturnType<typeof loadAll>>) {
  const sum = (f: (i: Item) => number) => d.items.reduce((a, i) => a + f(i), 0);
  const actual = sum((i) => i.actual), today = isoDay();
  const coming = d.guests.filter((g) => g.rsvp !== "no");
  return {
    ...guestStats(d.guests),
    budget: { total: w.budget_total, planned: sum((i) => i.planned), actual, paid: sum((i) => (i.paid ? i.actual : 0)), left: w.budget_total - actual },
    tasks: { total: d.tasks.length, done: d.tasks.filter((t) => t.done).length, overdue: d.tasks.filter((t) => !t.done && t.due_date && t.due_date < today).length },
    tables: { n: d.tables.length, cap: d.tables.reduce((a, t) => a + t.capacity, 0), seated: coming.filter((g) => g.table_id).length, unseated: coming.filter((g) => !g.table_id).length },
    days: daysUntil(w.date),
  };
}

/** Chairs of one table, in the order they are drawn: confirmed, waiting for an answer, free, over the limit. */
export function tableSeats(t: SeatTable, guests: { name: string; rsvp: string; seats: number; table_id: number | null }[]) {
  const here = guests.filter((g) => g.table_id === t.id);
  const taken = [...here.filter((g) => g.rsvp === "yes"), ...here.filter((g) => g.rsvp !== "yes")]
    .flatMap((g) => Array.from({ length: g.seats }, () => ({ name: g.name, state: g.rsvp === "yes" ? "yes" as const : "wait" as const })));
  const seats: { name?: string; state: "yes" | "wait" | "free" | "over" }[] = taken.map((s, i) => (i < t.capacity ? s : { ...s, state: "over" as const }));
  while (seats.length < t.capacity) seats.push({ state: "free" });
  return { seats, used: taken.length, yes: taken.filter((s) => s.state === "yes").length };
}
