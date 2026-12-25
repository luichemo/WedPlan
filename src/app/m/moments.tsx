"use client";
import { useSearchParams } from "next/navigation";
import Loading from "@/components/Loading";
import { Cloth, Medallion, Paper } from "@/components/Print";
import { useQuery } from "@/lib/data";
import { mediaUrl } from "@/lib/media";
import { rpc } from "@/lib/supabase";
import Uploader from "./uploader";

type Moments = { names: string; open: boolean; photos: { file: string; mime: string }[] } | null;

export default function MomentsPage() {
  const slug = useSearchParams().get("s") || "";
  const { data, error } = useQuery(async () => ({ m: await rpc<Moments>("get_moments", { p_slug: slug }) }), [slug]);
  if (!data) return <Loading error={error} />;
  if (!data.m) return <div className="grid min-h-svh place-items-center p-6 text-center text-soft">გვერდი ვერ მოიძებნა. გადაამოწმეთ ბმული.</div>;
  const { names, open, photos } = data.m;
  return (
    <div className="min-h-svh pb-16">
      <Cloth className="grid h-64 place-items-center px-5 sm:h-72">
        <Medallion className="absolute left-1/2 top-1/2 -z-10 w-[900px] max-w-none -translate-x-1/2 -translate-y-1/2 sm:w-[1100px]" />
        <Paper className="paper px-5 py-4 text-center sm:px-10" width={22}><p className="font-serif text-[28px] leading-9 text-print">{names}</p></Paper>
      </Cloth>
      <main className="mx-auto max-w-3xl px-4">
        <h1 className="mt-10 text-2xl font-medium leading-8">გაგვიზიარეთ თქვენი კადრები</h1>
        <div className="mt-5">{open ? <Uploader slug={slug} /> : <p className="card text-soft">ატვირთვა დახურულია</p>}</div>
        <div className="mt-8 columns-2 gap-2 md:columns-3">
          {photos.map((p) => p.mime.startsWith("video") ? <video key={p.file} src={mediaUrl("moments", p.file)} controls preload="metadata" className="mb-2 w-full rounded-lg" /> : <img key={p.file} src={mediaUrl("moments", p.file)} alt="" loading="lazy" className="mb-2 w-full rounded-lg" />)}
        </div>
      </main>
    </div>
  );
}
