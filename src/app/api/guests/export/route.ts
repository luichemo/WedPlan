import { actionWedding } from "@/lib/auth";
import { db } from "@/lib/db";
import { guestsOf } from "@/lib/stats";
import { RSVP_LABEL } from "@/lib/rsvp";
import { baseUrl } from "@/lib/util";

const SIDE: Record<string, string> = { bride: "პატარძალი", groom: "სასიძო", both: "საერთო" };
const q = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export async function GET() {
  let ctx;
  try { ctx = await actionWedding(); } catch { return new Response("unauthorized", { status: 401 }); }
  const { w } = ctx;
  const tables = Object.fromEntries((db.prepare("SELECT id,name FROM tables WHERE wedding_id=?").all(w.id) as { id: number; name: string }[]).map((t) => [t.id, t.name]));
  const rows = [["სახელი", "ჯგუფი", "მხარე", "თანმხლები", "ტელეფონი", "პასუხი", "რაოდენობა", "შენიშვნა", "მაგიდა", "Telegram", "პერსონალური ბმული"]];
  for (const g of guestsOf(w.id))
    rows.push([g.name, g.group_name || "", SIDE[g.side || ""] || "", String(g.plus_ones), g.phone || "", RSVP_LABEL[g.rsvp], String(g.rsvp_count || ""), g.rsvp_note || "", g.table_id ? tables[g.table_id] : "", g.tg_chat_id ? "კი" : "", `${baseUrl()}/w/${w.slug}?g=${g.token}`]);
  const csv = "﻿" + rows.map((r) => r.map(q).join(",")).join("\r\n");
  return new Response(csv, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="guests.csv"` } });
}
