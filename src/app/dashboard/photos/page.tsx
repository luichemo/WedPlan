"use client";
import { useState } from "react";
import QR from "qrcode";
import Loading from "@/components/Loading";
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
  return <button onClick={run} disabled={!list.length || msg.endsWith("…")} className="btn-ghost disabled:opacity-50">⬇️ ფოტოები არქივად {msg}</button>;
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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="h1">სტუმრების ფოტოები</h1><p className="text-sm text-stone-600">{photos.length} ფაილი · მოლოდინში {photos.filter((p) => !p.approved).length}</p></div>
        <ZipButton photos={photos} />
      </div>
      {!w.published && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">ატვირთვა იმუშავებს მოსაწვევის გამოქვეყნების შემდეგ.</p>}
      <div className="grid gap-4 md:grid-cols-3">
        <form action={photoSettings} className="card space-y-3">
          <h2 className="font-semibold">პარამეტრები</h2>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="enabled" defaultChecked={!!w.photos_enabled} /> ატვირთვა ჩართულია</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="auto" defaultChecked={!!w.photos_auto} /> ავტომატური გამოქვეყნება (გამორთვისას — თქვენი დამტკიცებით)</label>
          <button className="btn-ghost w-full">შენახვა</button>
          <p className="text-xs text-stone-500">ქორწილიდან 14 დღის შემდეგ ატვირთვა ავტომატურად იკეტება.</p>
        </form>
        <div className="card text-center"><h2 className="font-semibold">ფოტოების QR</h2><img src={qr} alt="" className="mx-auto mt-2 w-36" /><a href={qr} download="photos-qr.png" className="text-xs text-rose-brand">ჩამოტვირთვა</a><p className="mt-1 break-all text-[11px] text-stone-500">{momentsUrl(w.slug)}</p></div>
        <div className="card text-center"><h2 className="font-semibold">„იპოვე მაგიდა“ QR</h2><img src={qrTable} alt="" className="mx-auto mt-2 w-36" /><a href={qrTable} download="table-qr.png" className="text-xs text-rose-brand">ჩამოტვირთვა</a><p className="mt-1 break-all text-[11px] text-stone-500">{tableUrl(w.slug)}</p></div>
      </div>
      <Grid photos={photos} />
    </div>
  );
}
