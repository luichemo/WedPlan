import { must, sb } from "@/lib/supabase";
import { mutate } from "@/lib/data";
import { wedding } from "@/lib/session";
import type { GuestRow } from "@/lib/types";

const SIDES = ["bride", "groom", "both"];
const clamp = (n: number, max = 50) => Math.max(0, Math.min(max, Math.trunc(n) || 0));
const text = (f: FormData, k: string) => String(f.get(k) || "").trim();
function newGuest(name: string, group?: string | null, side?: string | null, plus = 0, phone?: string | null, family = false) {
  return { wedding_id: wedding().id, name: name.slice(0, 120), group_name: group || null, side: side && SIDES.includes(side) ? side : null, plus_ones: clamp(plus, 20), phone: phone || null, family };
}
const insert = (rows: ReturnType<typeof newGuest>[]) => (rows.length ? must(sb.from("guests").insert(rows)) : Promise.resolve());
const update = (id: number, patch: Partial<GuestRow>) => mutate(() => must(sb.from("guests").update(patch).eq("id", id)));

export const addGuest = (f: FormData) => mutate(async () => {
  const name = text(f, "name");
  if (name) await insert([newGuest(name, text(f, "group"), text(f, "side"), Number(f.get("plus_ones") || 0), text(f, "phone"), !!f.get("family"))]);
});

/** One guest per line. Optional "+N" at the end = companions, e.g. "ნინო ბერიძე +1". */
export const bulkAdd = (f: FormData) => mutate(() => {
  const lines = String(f.get("names") || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 1000);
  return insert(lines.map((l) => {
    const m = l.match(/^(.*?)\s*\+(\d+)$/);
    return newGuest(m ? m[1] : l, text(f, "group"), text(f, "side"), m ? Number(m[2]) : 0);
  }));
});

function parseCSV(src: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cur = ""; let q = false;
  const first = src.split("\n")[0];
  const sep = (first.match(/;/g)?.length || 0) > (first.match(/,/g)?.length || 0) ? ";" : ",";
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === '"' && src[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cur); cur = ""; }
    else if (c === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
    else if (c !== "\r") cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

/** CSV columns: name, group, side, plus_ones, phone (header row optional). Excel: "Save as CSV UTF-8". */
export const importCSV = (f: FormData) => mutate(async () => {
  const file = f.get("file") as File | null;
  if (!file || !file.size) return;
  const rows = parseCSV((await file.text()).replace(/^\ufeff/, ""));
  const NAME = ["name", "სახელი", "სახელი და გვარი"];
  const head = rows[0]?.map((h) => h.trim().toLowerCase()) || [];
  const hasHeader = head.some((h) => NAME.includes(h));
  const col = (keys: string[], d: number) => (hasHeader ? head.findIndex((h) => keys.includes(h)) : d);
  const at = [col(NAME, 0), col(["group", "ჯგუფი"], 1), col(["side", "მხარე"], 2), col(["plus_ones", "თანმხლები"], 3), col(["phone", "ტელეფონი"], 4)];
  const sideMap: Record<string, string> = { "პატარძალი": "bride", "სასიძო": "groom", "საერთო": "both" };
  await insert(rows.slice(hasHeader ? 1 : 0).map((r) => at.map((i) => (i >= 0 ? (r[i] || "").trim() : ""))).filter(([name]) => name)
    .map(([name, group, side, plus, phone]) => newGuest(name, group, sideMap[side] || side, Number(plus) || 0, phone)));
});

export async function updateGuest(f: FormData) {
  const rsvp = text(f, "rsvp") || "pending", side = text(f, "side");
  await update(Number(f.get("id")), {
    name: text(f, "name") || "სტუმარი", group_name: text(f, "group") || null, side: SIDES.includes(side) ? side : null,
    plus_ones: clamp(Number(f.get("plus_ones"))), phone: text(f, "phone") || null, family: !!f.get("family"),
    rsvp, rsvp_count: rsvp === "yes" ? Math.max(1, Number(f.get("rsvp_count") || 1)) : 0,
    ...(rsvp === "pending" ? { rsvp_locked: false } : {}), ...(rsvp === "no" ? { table_id: null } : {}),
  });
}
export const setGuestRsvp = (g: GuestRow, rsvp: string) => update(g.id, {
  rsvp, rsvp_count: rsvp === "yes" ? g.rsvp_count || 1 + g.plus_ones : 0,
  rsvp_locked: rsvp === "yes" || rsvp === "no", ...(rsvp === "no" ? { table_id: null } : {}),
});
export const unlockRsvp = (id: number) => update(id, { rsvp_locked: false });
export const deleteGuest = (id: number) => mutate(() => must(sb.from("guests").delete().eq("id", id)));
