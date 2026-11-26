import { db } from "./db";
import type { GuestRow } from "./stats";

export type RsvpStatus = "yes" | "no" | "maybe";
export const RSVP_LABEL: Record<string, string> = { yes: "მოდის", no: "ვერ მოდის", maybe: "ჯერ არ იცის", pending: "უპასუხო" };

export function deadlinePassed(deadline: string | null) {
  return !!deadline && new Date().toISOString().slice(0, 10) > deadline;
}

/** Single source of truth for guest answers (web + Telegram). */
export function setRsvp(g: GuestRow, deadline: string | null, status: RsvpStatus, count?: number, note?: string) {
  if (g.rsvp_locked) return { ok: false as const, error: "პასუხი უკვე დაფიქსირებულია. ცვლილებისთვის დაუკავშირდით მასპინძლებს." };
  if (deadlinePassed(deadline)) return { ok: false as const, error: "პასუხის მიღების ვადა ამოიწურა." };
  const max = 1 + (g.plus_ones || 0);
  const c = status === "yes" ? Math.min(Math.max(1, count || 1), Math.max(max, g.source === "public" ? 20 : max)) : 0;
  const locked = status === "maybe" ? 0 : 1;
  db.prepare("UPDATE guests SET rsvp=?, rsvp_count=?, rsvp_note=COALESCE(?,rsvp_note), rsvp_locked=?, responded_at=CURRENT_TIMESTAMP, table_id=CASE WHEN ?='no' THEN NULL ELSE table_id END WHERE id=?")
    .run(status, c, note || null, locked, status, g.id);
  return { ok: true as const };
}
