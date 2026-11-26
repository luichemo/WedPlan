import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import Uploader from "./uploader";

export default async function Moments({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const w = db.prepare("SELECT id,partner1,partner2,photos_enabled FROM weddings WHERE slug=? AND published=1").get(slug) as { id: number; partner1: string; partner2: string; photos_enabled: number } | undefined;
  if (!w) notFound();
  const photos = db.prepare("SELECT file,mime FROM photos WHERE wedding_id=? AND kind='moment' AND approved=1 ORDER BY id DESC LIMIT 300").all(w.id) as { file: string; mime: string }[];
  return (
    <div className="mx-auto max-w-3xl p-5">
      <header className="py-8 text-center"><p className="font-serif text-3xl">{w.partner1} & {w.partner2}</p><p className="mt-1 text-stone-600">გაგვიზიარეთ თქვენი კადრები 📸</p></header>
      {w.photos_enabled ? <Uploader slug={slug} /> : <p className="card text-center text-stone-600">ატვირთვა დახურულია</p>}
      <div className="mt-8 columns-2 gap-2 md:columns-3">
        {photos.map((p) => p.mime.startsWith("video") ? <video key={p.file} src={`/api/files/${p.file}`} controls preload="metadata" className="mb-2 w-full rounded-lg" /> : <img key={p.file} src={`/api/files/${p.file}`} alt="" loading="lazy" className="mb-2 w-full rounded-lg" />)}
      </div>
    </div>
  );
}
