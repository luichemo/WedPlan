"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { actionWedding } from "@/lib/auth";
import { removeUpload } from "@/lib/files";

export async function photoSettings(f: FormData) {
  const { w } = await actionWedding();
  db.prepare("UPDATE weddings SET photos_enabled=?, photos_auto=? WHERE id=?").run(f.get("enabled") ? 1 : 0, f.get("auto") ? 1 : 0, w.id);
  revalidatePath("/dashboard/photos");
}
export async function approvePhoto(id: number, approved: boolean) {
  const { w } = await actionWedding();
  db.prepare("UPDATE photos SET approved=? WHERE id=? AND wedding_id=?").run(approved ? 1 : 0, id, w.id);
  revalidatePath("/dashboard/photos");
}
export async function deletePhoto(id: number) {
  const { w } = await actionWedding();
  const p = db.prepare("SELECT file FROM photos WHERE id=? AND wedding_id=?").get(id, w.id) as { file: string } | undefined;
  if (!p) return;
  db.prepare("DELETE FROM photos WHERE id=?").run(id);
  removeUpload(p.file);
  revalidatePath("/dashboard/photos");
}
