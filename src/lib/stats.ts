import { db } from "./db";
import { daysUntil } from "./util";

export type GuestRow = {
  id: number; wedding_id: number; name: string; group_name: string | null; side: string | null; phone: string | null;
  plus_ones: number; family: number; rsvp: string; rsvp_count: number | null; rsvp_note: string | null;
  rsvp_locked: number; responded_at: string | null; source: string; token: string; table_id: number | null;
  opened_at: string | null; tg_chat_id: string | null; tg_username: string | null;
};
export const guestsOf = (wid: number) =>
  db.prepare("SELECT * FROM guests WHERE wedding_id=? ORDER BY id").all(wid) as GuestRow[];

/** Seats a guest occupies: confirmed count if answered yes, otherwise invited size. */
export const seatsOf = (g: GuestRow) => (g.rsvp === "yes" && g.rsvp_count ? g.rsvp_count : 1 + (g.plus_ones || 0));

export function weddingStats(wid: number, date: string | null, budgetTotal: number) {
  const gs = guestsOf(wid);
  const s = { invited: 0, yes: 0, no: 0, maybe: 0, pending: 0, people: 0, telegram: 0, opened: 0 };
  for (const g of gs) {
    s.invited += 1 + (g.plus_ones || 0);
    s[g.rsvp as "yes"]++;
    if (g.rsvp === "yes") s.people += g.rsvp_count || 1;
    if (g.tg_chat_id) s.telegram++;
    if (g.opened_at) s.opened++;
  }
  const b = db.prepare("SELECT COALESCE(SUM(planned),0) planned, COALESCE(SUM(actual),0) actual, COALESCE(SUM(CASE WHEN paid=1 THEN actual ELSE 0 END),0) paid FROM budget_items WHERE wedding_id=?").get(wid) as { planned: number; actual: number; paid: number };
  const t = db.prepare("SELECT COUNT(*) total, COALESCE(SUM(done),0) done, COALESCE(SUM(CASE WHEN done=0 AND due_date < date('now') THEN 1 ELSE 0 END),0) overdue FROM tasks WHERE wedding_id=?").get(wid) as { total: number; done: number; overdue: number };
  const tables = db.prepare("SELECT COUNT(*) n, COALESCE(SUM(capacity),0) cap FROM tables WHERE wedding_id=?").get(wid) as { n: number; cap: number };
  const seated = gs.filter((g) => g.table_id && g.rsvp !== "no").length;
  const unseated = gs.filter((g) => !g.table_id && g.rsvp !== "no").length;
  return { guests: gs.length, ...s, budget: { total: budgetTotal, ...b, left: budgetTotal - b.actual }, tasks: t, tables: { ...tables, seated, unseated }, days: daysUntil(date) };
}
