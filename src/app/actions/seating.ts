"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { actionWedding } from "@/lib/auth";

const done = () => revalidatePath("/dashboard", "layout");

export async function addTables(f: FormData) {
  const { w } = await actionWedding();
  const count = Math.max(1, Math.min(100, Number(f.get("count") || 1)));
  const cap = Math.max(1, Math.min(100, Number(f.get("capacity") || 10)));
  const shape = String(f.get("shape") || "round");
  const n = (db.prepare("SELECT COUNT(*) n FROM tables WHERE wedding_id=?").get(w.id) as { n: number }).n;
  const ins = db.prepare("INSERT INTO tables(wedding_id,name,capacity,shape) VALUES(?,?,?,?)");
  db.transaction(() => { for (let i = 1; i <= count; i++) ins.run(w.id, `მაგიდა ${n + i}`, cap, shape); })();
  done();
}
export async function updateTable(id: number, name: string, capacity: number) {
  const { w } = await actionWedding();
  db.prepare("UPDATE tables SET name=?, capacity=? WHERE id=? AND wedding_id=?").run(name.trim() || "მაგიდა", Math.max(1, capacity || 1), id, w.id);
  done();
}
export async function deleteTable(id: number) {
  const { w } = await actionWedding();
  db.prepare("DELETE FROM tables WHERE id=? AND wedding_id=?").run(id, w.id);
  done();
}
export async function assignGuest(guestId: number, tableId: number | null) {
  const { w } = await actionWedding();
  if (tableId !== null && !db.prepare("SELECT 1 FROM tables WHERE id=? AND wedding_id=?").get(tableId, w.id)) return;
  db.prepare("UPDATE guests SET table_id=? WHERE id=? AND wedding_id=?").run(tableId, guestId, w.id);
  done();
}
