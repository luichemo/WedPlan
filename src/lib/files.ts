import fs from "fs";
import path from "path";
import { UPLOAD_DIR } from "./db";
import { token } from "./util";

const TYPES: Record<string, { ext: string; max: number; kind: "image" | "video" | "audio" }> = {
  "image/jpeg": { ext: "jpg", max: 15e6, kind: "image" }, "image/png": { ext: "png", max: 15e6, kind: "image" },
  "image/webp": { ext: "webp", max: 15e6, kind: "image" }, "image/heic": { ext: "heic", max: 20e6, kind: "image" },
  "video/mp4": { ext: "mp4", max: 150e6, kind: "video" }, "video/quicktime": { ext: "mov", max: 150e6, kind: "video" },
  "audio/mpeg": { ext: "mp3", max: 15e6, kind: "audio" }, "audio/mp4": { ext: "m4a", max: 15e6, kind: "audio" }, "audio/x-m4a": { ext: "m4a", max: 15e6, kind: "audio" },
};
export const MIME_BY_EXT: Record<string, string> = Object.fromEntries(Object.entries(TYPES).map(([m, t]) => [t.ext, m]));

export async function saveUpload(file: File, allow: ("image" | "video" | "audio")[]) {
  const t = TYPES[file.type];
  if (!t || !allow.includes(t.kind)) throw new Error("ფაილის ტიპი არ არის მხარდაჭერილი");
  if (file.size > t.max) throw new Error("ფაილი ძალიან დიდია");
  const name = `${token(12)}.${t.ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
  return { name, mime: file.type, kind: t.kind };
}
export function removeUpload(name: string) {
  if (!/^[A-Za-z0-9_-]+\.[a-z0-9]+$/.test(name)) return;
  fs.rmSync(path.join(UPLOAD_DIR, name), { force: true });
}
