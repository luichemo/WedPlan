import { must, sb } from "@/lib/supabase";
import { mutate, refresh } from "@/lib/data";
import { wedding } from "@/lib/session";
import { upload } from "@/lib/media";
import { deleteFile } from "./photos";

export type SaveState = { ok?: string; error?: string } | undefined;

export async function saveInvitation(_: SaveState, f: FormData): Promise<SaveState> {
  const s = (k: string) => String(f.get(k) || "").trim() || null;
  if (!s("partner1") || !s("partner2")) return { error: "სახელები სავალდებულოა" };
  if (s("map_url") && !/^https?:\/\//i.test(s("map_url")!)) return { error: "რუკის ბმული უნდა იწყებოდეს https://-ით" };
  try {
    await must(sb.from("weddings").update({
      partner1: s("partner1"), partner2: s("partner2"), date: s("date"), time: s("time"), venue: s("venue"), city: s("city"), map_url: s("map_url"),
      rsvp_deadline: s("rsvp_deadline"), content: JSON.parse(String(f.get("content"))), theme: JSON.parse(String(f.get("theme"))),
      published: !!f.get("published"), password: s("password"),
    }).eq("id", wedding().id));
  } catch (e) { return { error: (e as Error).message }; }
  await refresh();
  return { ok: "შენახულია ✓" };
}

export async function addGalleryPhotos(files: File[]) {
  const w = wedding(), errors: string[] = [];
  for (const file of files) {
    try {
      const { path, mime } = await upload("gallery", w.slug, file, ["image"]);
      await must(sb.from("photos").insert({ wedding_id: w.id, file: path, mime, kind: "gallery", uploader: "couple" }));
    } catch (e) { errors.push(`${file.name}: ${(e as Error).message}`); }
  }
  await refresh();
  return errors;
}
export const deleteGalleryPhoto = (id: number) => mutate(() => deleteFile("gallery", id));
export const moderateWish = (id: number, hidden: boolean) => mutate(() => must(sb.from("wishes").update({ hidden }).eq("id", id)));
