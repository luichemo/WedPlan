"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { actionWedding } from "@/lib/auth";
import { token } from "@/lib/util";

const SIDES = ["bride", "groom", "both"];
function insert(wid: number, name: string, group: string | null, side: string | null, plus: number, phone?: string | null, family = 0) {
  db.prepare("INSERT INTO guests(wedding_id,name,group_name,side,plus_ones,phone,family,token) VALUES(?,?,?,?,?,?,?,?)")
    .run(wid, name.slice(0, 120), group || null, side && SIDES.includes(side) ? side : null, Math.max(0, Math.min(20, plus || 0)), phone || null, family, token(12));
}
const done = () => { revalidatePath("/dashboard", "layout"); };

export async function addGuest(f: FormData) {
  const { w } = await actionWedding();
  const name = String(f.get("name") || "").trim();
  if (!name) return;
  insert(w.id, name, String(f.get("group") || "").trim(), String(f.get("side") || ""), Number(f.get("plus_ones") || 0), String(f.get("phone") || "").trim(), f.get("family") ? 1 : 0);
  done();
}

/** One guest per line. Optional "+N" at the end = companions, e.g. "ნინო ბერიძე +1". */
export async function bulkAdd(f: FormData) {
  const { w } = await actionWedding();
  const group = String(f.get("group") || "").trim();
  const side = String(f.get("side") || "");
  const lines = String(f.get("names") || "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 1000);
  const tx = db.transaction(() => {
    for (const l of lines) {
      const m = l.match(/^(.*?)\s*\+(\d+)$/);
      insert(w.id, m ? m[1] : l, group, side, m ? Number(m[2]) : 0);
    }
  });
  tx();
  done();
}

function parseCSV(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cur = ""; let q = false;
  const sep = (text.split("\n")[0].match(/;/g)?.length || 0) > (text.split("\n")[0].match(/,/g)?.length || 0) ? ";" : ",";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(cur); cur = ""; }
    else if (c === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
    else if (c !== "\r") cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

/** CSV columns: name, group, side, plus_ones, phone (header row optional). Excel: "Save as CSV UTF-8". */
export async function importCSV(f: FormData) {
  const { w } = await actionWedding();
  const file = f.get("file") as File | null;
  if (!file || !file.size) return;
  const rows = parseCSV((await file.text()).replace(/^﻿/, ""));
  const head = rows[0]?.map((h) => h.trim().toLowerCase()) || [];
  const hasHeader = head.some((h) => ["name", "სახელი", "სახელი და გვარი"].includes(h));
  const idx = (keys: string[], d: number) => { const i = head.findIndex((h) => keys.includes(h)); return hasHeader ? i : d; };
  const ni = idx(["name", "სახელი", "სახელი და გვარი"], 0), gi = idx(["group", "ჯგუფი"], 1), si = idx(["side", "მხარე"], 2), pi = idx(["plus_ones", "თანმხლები"], 3), phi = idx(["phone", "ტელეფონი"], 4);
  const sideMap: Record<string, string> = { "პატარძალი": "bride", "სასიძო": "groom", "საერთო": "both" };
  const tx = db.transaction(() => {
    for (const r of rows.slice(hasHeader ? 1 : 0)) {
      const name = (r[ni] || "").trim();
      if (!name) continue;
      const side = (r[si] || "").trim();
      insert(w.id, name, gi >= 0 ? r[gi]?.trim() : null, sideMap[side] || side, Number(pi >= 0 ? r[pi] : 0) || 0, phi >= 0 ? r[phi]?.trim() : null);
    }
  });
  tx();
  done();
}

export async function updateGuest(f: FormData) {
  const { w } = await actionWedding();
  const id = Number(f.get("id"));
  const rsvp = String(f.get("rsvp") || "pending");
  const count = rsvp === "yes" ? Math.max(1, Number(f.get("rsvp_count") || 1)) : 0;
  db.prepare(`UPDATE guests SET name=?, group_name=?, side=?, plus_ones=?, phone=?, family=?, rsvp=?, rsvp_count=?,
      rsvp_locked=CASE WHEN ?='pending' THEN 0 ELSE rsvp_locked END,
      table_id=CASE WHEN ?='no' THEN NULL ELSE table_id END WHERE id=? AND wedding_id=?`)
    .run(String(f.get("name") || "").trim() || "სტუმარი", String(f.get("group") || "").trim() || null, String(f.get("side") || "") || null,
      Math.max(0, Number(f.get("plus_ones") || 0)), String(f.get("phone") || "").trim() || null, f.get("family") ? 1 : 0,
      rsvp, count, rsvp, rsvp, id, w.id);
  done();
}

export async function setGuestRsvp(id: number, rsvp: string) {
  const { w } = await actionWedding();
  if (!["pending", "yes", "no", "maybe"].includes(rsvp)) return;
  db.prepare(`UPDATE guests SET rsvp=?, rsvp_count=CASE WHEN ?='yes' THEN COALESCE(NULLIF(rsvp_count,0),1+plus_ones) ELSE 0 END,
    rsvp_locked=CASE WHEN ? IN ('pending','maybe') THEN 0 ELSE 1 END, table_id=CASE WHEN ?='no' THEN NULL ELSE table_id END
    WHERE id=? AND wedding_id=?`).run(rsvp, rsvp, rsvp, rsvp, id, w.id);
  done();
}

export async function unlockRsvp(id: number) {
  const { w } = await actionWedding();
  db.prepare("UPDATE guests SET rsvp_locked=0 WHERE id=? AND wedding_id=?").run(id, w.id);
  done();
}

export async function deleteGuest(id: number) {
  const { w } = await actionWedding();
  db.prepare("DELETE FROM guests WHERE id=? AND wedding_id=?").run(id, w.id);
  done();
}
