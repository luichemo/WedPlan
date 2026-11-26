import fs from "fs";
import path from "path";
import { ZipArchive } from "archiver";
import { PassThrough, Readable } from "stream";
import { actionWedding } from "@/lib/auth";
import { db, UPLOAD_DIR } from "@/lib/db";

export async function GET() {
  let ctx;
  try { ctx = await actionWedding(); } catch { return new Response("unauthorized", { status: 401 }); }
  const files = db.prepare("SELECT file FROM photos WHERE wedding_id=? AND kind='moment' AND approved=1 AND mime LIKE 'image/%'").all(ctx.w.id) as { file: string }[];
  const zip = new ZipArchive({ store: true });
  const out = new PassThrough();
  zip.pipe(out);
  for (const f of files) { const p = path.join(UPLOAD_DIR, f.file); if (fs.existsSync(p)) zip.file(p, { name: f.file }); }
  zip.finalize();
  return new Response(Readable.toWeb(out) as ReadableStream, { headers: { "content-type": "application/zip", "content-disposition": 'attachment; filename="wedding-photos.zip"' } });
}
