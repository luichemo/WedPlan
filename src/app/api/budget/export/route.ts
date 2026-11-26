import { actionWedding } from "@/lib/auth";
import { db } from "@/lib/db";

const q = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
export async function GET() {
  let ctx;
  try { ctx = await actionWedding(); } catch { return new Response("unauthorized", { status: 401 }); }
  const items = db.prepare("SELECT * FROM budget_items WHERE wedding_id=? ORDER BY category,id").all(ctx.w.id) as { category: string; title: string; planned: number; actual: number; paid: number; note: string | null }[];
  const rows = [["კატეგორია", "დასახელება", "დაგეგმილი", "რეალური", "გადახდილი", "შენიშვნა"], ...items.map((i) => [i.category, i.title, i.planned, i.actual, i.paid ? "კი" : "არა", i.note || ""])];
  return new Response("﻿" + rows.map((r) => r.map(q).join(",")).join("\r\n"), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="budget.csv"' } });
}
