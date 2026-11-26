import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { saveUpload } from "@/lib/files";
import { daysUntil } from "@/lib/util";

export async function POST(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const w = db.prepare("SELECT id,date,photos_enabled,photos_auto FROM weddings WHERE slug=? AND published=1").get(slug) as { id: number; date: string | null; photos_enabled: number; photos_auto: number } | undefined;
  if (!w || !w.photos_enabled) return NextResponse.json({ error: "ატვირთვა გამორთულია" }, { status: 403 });
  const d = daysUntil(w.date);
  if (d !== null && d < -14) return NextResponse.json({ error: "ატვირთვა დასრულებულია" }, { status: 403 });
  const f = await req.formData();
  const name = String(f.get("name") || "").trim().slice(0, 80) || null;
  const files = (f.getAll("files") as File[]).slice(0, 30);
  let ok = 0; const errors: string[] = [];
  for (const file of files) {
    try {
      const s = await saveUpload(file, ["image", "video"]);
      db.prepare("INSERT INTO photos(wedding_id,file,mime,kind,uploader,approved) VALUES(?,?,?,'moment',?,?)").run(w.id, s.name, s.mime, name, w.photos_auto);
      ok++;
    } catch (e) { errors.push(`${file.name}: ${(e as Error).message}`); }
  }
  return NextResponse.json({ ok, errors, pending: !w.photos_auto });
}
