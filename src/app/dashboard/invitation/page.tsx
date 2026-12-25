"use client";
import { ExternalLink } from "lucide-react";
import Loading from "@/components/Loading";
import { Dot, Head } from "@/components/Page";
import { useQuery } from "@/lib/data";
import { useWedding } from "@/lib/session";
import { must, sb } from "@/lib/supabase";
import { withDefaults } from "@/lib/content";
import { inviteUrl } from "@/lib/util";
import Editor from "./editor";
import Wishes from "./wishes";
import QR from "qrcode";

export default function InvitationPage() {
  const { w } = useWedding();
  const url = inviteUrl(w.slug);
  const { data, error } = useQuery(async () => {
    const [gallery, wishes, qr, opened] = await Promise.all([
      must(sb.from("photos").select("id,file").eq("wedding_id", w.id).eq("kind", "gallery").order("id")),
      must(sb.from("wishes").select("id,name,message,hidden").eq("wedding_id", w.id).order("id", { ascending: false })),
      QR.toDataURL(url, { margin: 1, width: 360 }),
      sb.from("guests").select("id", { count: "exact", head: true }).eq("wedding_id", w.id).not("opened_at", "is", null)]);
    return { gallery, wishes, qr, views: opened.count || 0 };
  });
  if (!data) return <Loading error={error} />;
  const { gallery, wishes, qr, views } = data;
  const { content, theme } = withDefaults(w);
  return (
    <div className="space-y-6">
      <Head title="ონლაინ მოსაწვევი" sub={<><Dot tone={w.published ? "good" : "quiet"} />{" "}{w.published ? "გამოქვეყნებულია" : "მონახაზი"} · პერსონალური მოსაწვევი გახსნა {views} სტუმარმა</>}>
        <a href={url} target="_blank" className="btn-ghost">ნახვა<ExternalLink size={16} strokeWidth={1.5} /></a>
      </Head>
      <Editor w={{ partner1: w.partner1, partner2: w.partner2, date: w.date, time: w.time, venue: w.venue, city: w.city, map_url: w.map_url, rsvp_deadline: w.rsvp_deadline, published: w.published, password: w.password }}
        content={content} theme={theme} gallery={gallery} url={url} qr={qr} />
      <Wishes wishes={wishes} />
    </div>
  );
}
