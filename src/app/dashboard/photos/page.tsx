import QR from "qrcode";
import { requireWedding } from "@/lib/auth";
import { db } from "@/lib/db";
import { baseUrl } from "@/lib/util";
import { photoSettings } from "@/app/actions/photos";
import Grid from "./grid";

export type Photo = { id: number; file: string; mime: string; uploader: string | null; approved: number; created_at: string };

export default async function PhotosPage() {
  const { w } = await requireWedding();
  const photos = db.prepare("SELECT * FROM photos WHERE wedding_id=? AND kind='moment' ORDER BY approved, id DESC").all(w.id) as Photo[];
  const url = `${baseUrl()}/m/${w.slug}`, tableUrl = `${baseUrl()}/w/${w.slug}/table`;
  const [qr, qrTable] = await Promise.all([QR.toDataURL(url, { margin: 1, width: 400 }), QR.toDataURL(tableUrl, { margin: 1, width: 400 })]);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="h1">სტუმრების ფოტოები</h1><p className="text-sm text-stone-600">{photos.length} ფაილი · მოლოდინში {photos.filter((p) => !p.approved).length}</p></div>
        <a href="/api/photos/zip" className="btn-ghost">⬇️ ფოტოები არქივად</a>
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
        <div className="card text-center"><h2 className="font-semibold">ფოტოების QR</h2><img src={qr} alt="" className="mx-auto mt-2 w-36" /><a href={qr} download="photos-qr.png" className="text-xs text-rose-brand">ჩამოტვირთვა</a><p className="mt-1 break-all text-[11px] text-stone-500">{url}</p></div>
        <div className="card text-center"><h2 className="font-semibold">„იპოვე მაგიდა“ QR</h2><img src={qrTable} alt="" className="mx-auto mt-2 w-36" /><a href={qrTable} download="table-qr.png" className="text-xs text-rose-brand">ჩამოტვირთვა</a><p className="mt-1 break-all text-[11px] text-stone-500">{tableUrl}</p></div>
      </div>
      <Grid photos={photos} />
    </div>
  );
}
