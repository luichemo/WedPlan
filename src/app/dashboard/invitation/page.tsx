import { requireWedding, parseJSON } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEFAULT_CONTENT, DEFAULT_THEME, type Content, type Theme } from "@/lib/content";
import { baseUrl } from "@/lib/util";
import Editor from "./editor";
import Wishes from "./wishes";
import QR from "qrcode";

export default async function InvitationPage() {
  const { w } = await requireWedding();
  const content = parseJSON<Content>(w.content, DEFAULT_CONTENT);
  const theme = parseJSON<Theme>(w.theme, DEFAULT_THEME);
  const gallery = db.prepare("SELECT id,file FROM photos WHERE wedding_id=? AND kind='gallery' ORDER BY id").all(w.id) as { id: number; file: string }[];
  const wishes = db.prepare("SELECT * FROM wishes WHERE wedding_id=? ORDER BY id DESC").all(w.id) as { id: number; name: string; message: string; hidden: number; created_at: string }[];
  const url = `${baseUrl()}/w/${w.slug}`;
  const qr = await QR.toDataURL(url, { margin: 1, width: 360 });
  const views = db.prepare("SELECT COUNT(*) n FROM guests WHERE wedding_id=? AND opened_at IS NOT NULL").get(w.id) as { n: number };
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="h1">ონლაინ მოსაწვევი</h1><p className="text-sm text-stone-600">{w.published ? "🟢 გამოქვეყნებულია" : "⚪ მონახაზი"} · პერსონალური მოსაწვევი გახსნა {views.n} სტუმარმა</p></div>
        <a href={`/w/${w.slug}`} target="_blank" className="btn-ghost">👁 ნახვა</a>
      </div>
      <Editor w={{ partner1: w.partner1, partner2: w.partner2, date: w.date, time: w.time, venue: w.venue, city: w.city, map_url: w.map_url, rsvp_deadline: w.rsvp_deadline, published: !!w.published, password: w.password }}
        content={content} theme={theme} gallery={gallery} url={url} qr={qr} />
      <Wishes wishes={wishes} />
    </div>
  );
}
