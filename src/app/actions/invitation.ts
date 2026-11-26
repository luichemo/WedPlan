"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { actionWedding, parseJSON } from "@/lib/auth";
import { DEFAULT_CONTENT, DEFAULT_THEME, type Content, type Theme } from "@/lib/content";
import { removeUpload } from "@/lib/files";

export type SaveState = { ok?: string; error?: string } | undefined;

export async function saveInvitation(_: SaveState, f: FormData): Promise<SaveState> {
  const { w } = await actionWedding();
  const s = (k: string) => String(f.get(k) || "").trim() || null;
  const content = parseJSON<Content>(String(f.get("content") || ""), DEFAULT_CONTENT);
  const theme = parseJSON<Theme>(String(f.get("theme") || ""), DEFAULT_THEME);
  if (!s("partner1") || !s("partner2")) return { error: "სახელები სავალდებულოა" };
  db.prepare(`UPDATE weddings SET partner1=?, partner2=?, date=?, time=?, venue=?, city=?, map_url=?, rsvp_deadline=?,
    content=?, theme=?, published=?, password=? WHERE id=?`)
    .run(s("partner1"), s("partner2"), s("date"), s("time"), s("venue"), s("city"), s("map_url"), s("rsvp_deadline"),
      JSON.stringify(content), JSON.stringify(theme), f.get("published") ? 1 : 0, s("password"), w.id);
  revalidatePath("/", "layout");
  return { ok: "შენახულია ✓" };
}

export async function deleteGalleryPhoto(id: number) {
  const { w } = await actionWedding();
  const p = db.prepare("SELECT file FROM photos WHERE id=? AND wedding_id=?").get(id, w.id) as { file: string } | undefined;
  if (!p) return;
  db.prepare("DELETE FROM photos WHERE id=?").run(id);
  removeUpload(p.file);
  revalidatePath("/dashboard", "layout");
}

export async function moderateWish(id: number, hidden: boolean) {
  const { w } = await actionWedding();
  db.prepare("UPDATE wishes SET hidden=? WHERE id=? AND wedding_id=?").run(hidden ? 1 : 0, id, w.id);
  revalidatePath("/dashboard", "layout");
}
