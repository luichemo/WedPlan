import { NextResponse } from "next/server";
import { actionWedding } from "@/lib/auth";
import { db } from "@/lib/db";
import { saveUpload } from "@/lib/files";

/** Couple uploads: invitation gallery photos or music. */
export async function POST(req: Request) {
  let ctx;
  try { ctx = await actionWedding(); } catch { return NextResponse.json({ error: "unauthorized" }, { status: 401 }); }
  const f = await req.formData();
  const kind = String(f.get("kind") || "gallery");
  try {
    const out = [];
    for (const file of f.getAll("files") as File[]) {
      const s = await saveUpload(file, kind === "music" ? ["audio"] : ["image"]);
      if (kind === "gallery") db.prepare("INSERT INTO photos(wedding_id,file,mime,kind,uploader,approved) VALUES(?,?,?,'gallery','couple',1)").run(ctx.w.id, s.name, s.mime);
      out.push(`/api/files/${s.name}`);
    }
    return NextResponse.json({ files: out });
  } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 400 }); }
}
