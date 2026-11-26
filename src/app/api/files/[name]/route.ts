import fs from "fs";
import path from "path";
import { UPLOAD_DIR } from "@/lib/db";
import { MIME_BY_EXT } from "@/lib/files";

export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[A-Za-z0-9_-]+\.[a-z0-9]+$/.test(name)) return new Response("bad", { status: 400 });
  const p = path.join(UPLOAD_DIR, name);
  if (!fs.existsSync(p)) return new Response("not found", { status: 404 });
  const size = fs.statSync(p).size;
  const type = MIME_BY_EXT[name.split(".").pop()!] || "application/octet-stream";
  const download = new URL(req.url).searchParams.has("download");
  const headers: Record<string, string> = { "content-type": type, "cache-control": "public, max-age=31536000, immutable", "accept-ranges": "bytes" };
  if (download) headers["content-disposition"] = `attachment; filename="${name}"`;
  const range = req.headers.get("range")?.match(/bytes=(\d*)-(\d*)/);
  if (range) {
    const start = Number(range[1] || 0), end = range[2] ? Number(range[2]) : size - 1;
    const stream = fs.createReadStream(p, { start, end });
    return new Response(stream as unknown as ReadableStream, { status: 206, headers: { ...headers, "content-range": `bytes ${start}-${end}/${size}`, "content-length": String(end - start + 1) } });
  }
  return new Response(fs.readFileSync(p), { headers: { ...headers, "content-length": String(size) } });
}
