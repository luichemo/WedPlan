"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import QR from "qrcode";
import Loading from "@/components/Loading";
import { Head } from "@/components/Page";
import { Paper } from "@/components/Print";
import { useQuery } from "@/lib/data";
import { useWedding } from "@/lib/session";
import { mediaUrl } from "@/lib/media";
import { all, sb } from "@/lib/supabase";
import { momentsUrl, saveFile, tableUrl } from "@/lib/util";
import { photoSettings } from "@/lib/actions/photos";
import type { Photo } from "@/lib/types";
import Grid from "./grid";

function ZipButton({ photos }: { photos: Photo[] }) {
  const [msg, setMsg] = useState("");
  const list = photos.filter((p) => p.approved && p.mime.startsWith("image/"));
  async function run() {
    const { downloadZip } = await import("client-zip");
    async function* files() {
      for (const [i, p] of list.entries()) {
        setMsg(`${i + 1}/${list.length}…`);
        const r = await fetch(mediaUrl("moments", p.file));
        if (r.ok) yield { name: p.file.split("/").pop()!, input: r };
      }
    }
    try { saveFile("wedding-photos.zip", await downloadZip(files()).blob()); setMsg(""); } catch { setMsg("ვერ ჩამოიტვირთა, სცადეთ ხელახლა"); }
  }
  return <button onClick={run} disabled={!list.length || msg.endsWith("…")} className="btn-ghost"><Download size={16} strokeWidth={1.5} />ფოტოები არქივად {msg}</button>;
}

export default function PhotosPage() {
  const { w } = useWedding();
  const { data, error } = useQuery(async () => {
    const [photos, qr, qrTable] = await Promise.all([
      all<Photo>((a, b) => sb.from("photos").select("*").eq("wedding_id", w.id).eq("kind", "moment").order("approved").order("id", { ascending: false }).range(a, b)),
      QR.toDataURL(momentsUrl(w.slug), { margin: 1, width: 400 }), QR.toDataURL(tableUrl(w.slug), { margin: 1, width: 400 })]);
    return { photos, qr, qrTable };
  });
  if (!data) return <Loading error={error} />;
  const { photos, qr, qrTable } = data;
  return (
    <div className="space-y-6">
      <Head title="სტუმრების ფოტოები" sub={`${photos.length} ფაილი · მოლოდინში ${photos.filter((p) => !p.approved).length}`}><ZipButton photos={photos} /></Head>
      {!w.published && <p className="note">ატვირთვა იმუშავებს მოსაწვევის გამოქვეყნების შემდეგ</p>}
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
        <form action={photoSettings} className="card flex flex-col gap-4">
          <h2 className="h2">პარამეტრები</h2>
          <label className="check"><input type="checkbox" name="enabled" defaultChecked={!!w.photos_enabled} />ატვირთვა ჩართულია</label>
          <label className="check items-start leading-5"><input type="checkbox" className="mt-0.5" name="auto" defaultChecked={!!w.photos_auto} /><span>ავტომატური გამოქვეყნება<span className="block text-[13px] text-faint">გამორთვისას ფოტო თქვენი დამტკიცებით ჩნდება</span></span></label>
          <p className="text-[13px] leading-5 text-faint">ქორწილიდან 14 დღის შემდეგ ატვირთვა ავტომატურად იკეტება.</p>
          <button className="btn-ghost mt-auto self-start">შენახვა</button>
        </form>
        <section className="card grid grid-cols-1 gap-6 sm:grid-cols-2">
          <Code title="ფოტოების QR" text="გაგვიზიარეთ თქვენი კადრები" src={qr} file="photos-qr.png" url={momentsUrl(w.slug)} />
          <Code title="მაგიდის QR" text="იპოვეთ თქვენი მაგიდა" src={qrTable} file="table-qr.png" url={tableUrl(w.slug)} />
        </section>
      </div>
      <Grid photos={photos} />
    </div>
  );
}

function Code({ title, text, src, file, url }: { title: string; text: string; src: string; file: string; url: string }) {
  return (
    <div className="flex min-w-0 flex-col items-start gap-4">
      <h2 className="h2">{title}</h2>
      <Paper width={20} className="light w-48 self-center bg-white px-2 pb-3 pt-1 text-center"><img src={src} alt={title} className="w-full" /><p className="font-serif text-[13px] leading-5 text-print">{text}</p></Paper>
      <div className="mt-auto w-full"><a href={url} target="_blank" className="block truncate text-[13px] text-faint underline-offset-4 hover:underline">{url.replace(/^https?:\/\//, "")}</a>
        <a href={src} download={file} className="btn-ghost btn-sm mt-3"><Download size={16} strokeWidth={1.5} />ჩამოტვირთვა</a></div>
    </div>
  );
}
