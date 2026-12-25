import { must, sb } from "@/lib/supabase";
import { mutate } from "@/lib/data";
import { wedding } from "@/lib/session";
import type { Bucket } from "@/lib/media";

export async function deleteFile(bucket: Bucket, id: number) {
  const { file } = await must(sb.from("photos").select("file").eq("id", id).single());
  await must(sb.storage.from(bucket).remove([file]));
  await must(sb.from("photos").delete().eq("id", id));
}
export const photoSettings = (f: FormData) =>
  mutate(() => must(sb.from("weddings").update({ photos_enabled: !!f.get("enabled"), photos_auto: !!f.get("auto") }).eq("id", wedding().id)));
export const approvePhoto = (id: number, approved: boolean) => mutate(() => must(sb.from("photos").update({ approved }).eq("id", id)));
export const deletePhoto = (id: number) => mutate(() => deleteFile("moments", id));
