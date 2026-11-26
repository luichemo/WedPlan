import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { currentUser, parseJSON, type Wedding } from "@/lib/auth";
import type { GuestRow } from "@/lib/stats";
import { DEFAULT_CONTENT, DEFAULT_THEME, DESIGNS, type Content, type Theme } from "@/lib/content";
import { botUsername } from "@/lib/telegram";
import { deadlinePassed } from "@/lib/rsvp";
import Invitation from "./invitation";
import PasswordGate from "./gate";

const get = (slug: string) => db.prepare("SELECT * FROM weddings WHERE slug=?").get(slug) as Wedding | undefined;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const w = get((await params).slug);
  return w ? { title: `${w.partner1} & ${w.partner2}`, description: "გეპატიჟებით ჩვენს ქორწილში", robots: { index: false } } : {};
}

export default async function Page({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ g?: string }> }) {
  const { slug } = await params;
  const { g: gt } = await searchParams;
  const w = get(slug);
  if (!w) notFound();
  const user = await currentUser();
  const isMember = !!user && !!db.prepare("SELECT 1 FROM members WHERE wedding_id=? AND user_id=?").get(w.id, user.id);
  if (!w.published && !isMember) return <div className="grid min-h-screen place-items-center p-6 text-center font-serif text-xl">მოსაწვევი ჯერ მზადდება 💌</div>;

  const guest = gt ? (db.prepare("SELECT * FROM guests WHERE token=? AND wedding_id=?").get(gt, w.id) as GuestRow | undefined) : undefined;
  if (w.password && !guest && !isMember && !(await cookies()).get(`inv_${w.id}`)) return <PasswordGate slug={slug} names={`${w.partner1} & ${w.partner2}`} />;
  if (guest && !guest.opened_at && !isMember) db.prepare("UPDATE guests SET opened_at=CURRENT_TIMESTAMP WHERE id=?").run(guest.id);

  const content = parseJSON<Content>(w.content, DEFAULT_CONTENT);
  const theme = parseJSON<Theme>(w.theme, DEFAULT_THEME);
  const table = guest?.table_id && content.show_table ? (db.prepare("SELECT name FROM tables WHERE id=?").get(guest.table_id) as { name: string } | undefined)?.name : undefined;
  const gallery = (db.prepare("SELECT file FROM photos WHERE wedding_id=? AND kind='gallery' ORDER BY id").all(w.id) as { file: string }[]).map((p) => `/api/files/${p.file}`);
  const wishes = db.prepare("SELECT name,message FROM wishes WHERE wedding_id=? AND hidden=0 ORDER BY id DESC LIMIT 100").all(w.id) as { name: string; message: string }[];
  const bot = guest && !guest.tg_chat_id ? await botUsername() : null;

  return (
    <Invitation
      w={{ slug, partner1: w.partner1, partner2: w.partner2, date: w.date, time: w.time, venue: w.venue, city: w.city, map_url: w.map_url, rsvp_deadline: w.rsvp_deadline, closed: deadlinePassed(w.rsvp_deadline), photos: !!w.photos_enabled }}
      content={content} theme={theme} design={DESIGNS[theme.design] || DESIGNS.classic}
      guest={guest ? { token: guest.token, name: guest.name, family: !!guest.family, plus_ones: guest.plus_ones, rsvp: guest.rsvp, rsvp_count: guest.rsvp_count, locked: !!guest.rsvp_locked, table } : null}
      telegram={bot && guest ? `https://t.me/${bot}?start=${guest.token}` : null}
      gallery={gallery} wishes={wishes} preview={!w.published}
    />
  );
}
