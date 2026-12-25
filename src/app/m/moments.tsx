"use client";
import { useSearchParams } from "next/navigation";
import Loading from "@/components/Loading";
import { useQuery } from "@/lib/data";
import { mediaUrl } from "@/lib/media";
import { rpc } from "@/lib/supabase";
import Uploader from "./uploader";

type Moments = { names: string; open: boolean; photos: { file: string; mime: string }[] } | null;

export default function MomentsPage() {
  const slug = useSearchParams().get("s") || "";
  const { data, error } = useQuery(async () => ({ m: await rpc<Moments>("get_moments", { p_slug: slug }) }), [slug]);
  if (!data) return <Loading error={error} />;
  if (!data.m) return <div className="grid min-h-screen place-items-center p-6 text-center">გვერდი ვერ მოიძებნა. გადაამოწმეთ ბმული.</div>;
  const { names, open, photos } = data.m;
  return (
    <div className="mx-auto max-w-3xl p-5">
      <header className="py-8 text-center"><p className="font-serif text-3xl">{names}</p><p className="mt-1 text-stone-600">გაგვიზიარეთ თქვენი კადრები 📸</p></header>
      {open ? <Uploader slug={slug} /> : <p className="card text-center text-stone-600">ატვირთვა დახურულია</p>}
      <div className="mt-8 columns-2 gap-2 md:columns-3">
        {photos.map((p) => p.mime.startsWith("video") ? <video key={p.file} src={mediaUrl("moments", p.file)} controls preload="metadata" className="mb-2 w-full rounded-lg" /> : <img key={p.file} src={mediaUrl("moments", p.file)} alt="" loading="lazy" className="mb-2 w-full rounded-lg" />)}
      </div>
    </div>
  );
}
