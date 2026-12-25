import { rpc, sb } from "./supabase";

type Kind = "image" | "video" | "audio";
const TYPES: Record<string, { ext: string; kind: Kind }> = {
  "image/jpeg": { ext: "jpg", kind: "image" }, "image/png": { ext: "png", kind: "image" }, "image/webp": { ext: "webp", kind: "image" },
  "image/heic": { ext: "heic", kind: "image" }, "image/heif": { ext: "heif", kind: "image" },
  "video/mp4": { ext: "mp4", kind: "video" }, "video/quicktime": { ext: "mov", kind: "video" },
  "audio/mpeg": { ext: "mp3", kind: "audio" }, "audio/mp4": { ext: "m4a", kind: "audio" }, "audio/x-m4a": { ext: "m4a", kind: "audio" },
};
const BY_EXT: Record<string, string> = { jpeg: "image/jpeg", ...Object.fromEntries(Object.entries(TYPES).map(([m, t]) => [t.ext, m])), m4a: "audio/mp4" };
/** Same limits as the buckets in supabase/migrations. */
const LIMIT = { gallery: 15 * 1024 * 1024, moments: 50 * 1024 * 1024 };
export type Bucket = keyof typeof LIMIT;

export const mediaUrl = (bucket: Bucket, file: string, download = false) =>
  sb.storage.from(bucket).getPublicUrl(file, download ? { download: file.split("/").pop()! } : undefined).data.publicUrl;

/** Phone photos are 4–12 MB; free storage is 1 GB in total, so photos are scaled to 2560px before upload. */
async function shrink(file: Blob): Promise<Blob> {
  try {
    const img = await createImageBitmap(file, { imageOrientation: "from-image" });
    const k = Math.min(1, 2560 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext("2d")!;
    x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(img, 0, 0, c.width, c.height);
    img.close();
    const out = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85));
    return out && out.size < file.size ? out : file;
  } catch { return file; } // e.g. HEIC outside Safari: upload the original
}

export async function upload(bucket: Bucket, slug: string, file: File, allow: Kind[]) {
  let type = file.type === "audio/mp3" ? "audio/mpeg" : file.type || BY_EXT[file.name.split(".").pop()!.toLowerCase()] || "";
  if (!TYPES[type] || !allow.includes(TYPES[type].kind)) throw new Error("ფაილის ტიპი არ არის მხარდაჭერილი");
  let body: Blob = file;
  if (TYPES[type].kind === "image") { body = await shrink(file); if (body !== file) type = body.type; }
  if (body.size > LIMIT[bucket]) throw new Error(`ფაილი ძალიან დიდია (მაქს. ${LIMIT[bucket] / 1024 / 1024} MB)`);
  const path = `${slug}/${crypto.randomUUID()}.${TYPES[type].ext}`;
  const { error } = await sb.storage.from(bucket).upload(path, new Blob([body], { type }), { contentType: type, cacheControl: "31536000" });
  if (error) { console.error(error); throw new Error("ვერ აიტვირთა, სცადეთ ხელახლა"); }
  return { path, mime: type };
}

/** Guest upload. Good files are kept even when others in the same batch fail. */
export async function uploadMoments(slug: string, name: string, files: File[], progress: (done: number, total: number) => void) {
  const list = files.slice(0, 30), errors: string[] = [];
  let ok = 0, pending = false;
  for (const [i, file] of list.entries()) {
    progress(i + 1, list.length);
    try {
      const { path } = await upload("moments", slug, file, ["image", "video"]);
      const r = await rpc<{ error?: string; pending?: boolean }>("add_moment", { p_slug: slug, p_path: path, p_uploader: name });
      if (r.error) throw new Error("ატვირთვა დახურულია");
      ok++; pending = !!r.pending;
    } catch (e) { errors.push(`${file.name}: ${(e as Error).message}`); }
  }
  if (files.length > list.length) errors.push(`ერთ ჯერზე მაქსიმუმ 30 ფაილი იტვირთება — დარჩა ${files.length - list.length}`);
  return { ok, pending, errors };
}
