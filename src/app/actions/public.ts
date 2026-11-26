"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import type { Wedding } from "@/lib/auth";
import type { GuestRow } from "@/lib/stats";
import { setRsvp, type RsvpStatus } from "@/lib/rsvp";
import { token } from "@/lib/util";

export type PubState = { ok?: string; error?: string } | undefined;
const W = (slug: string) => db.prepare("SELECT * FROM weddings WHERE slug=? AND published=1").get(slug) as Wedding | undefined;

export async function submitRsvp(_: PubState, f: FormData): Promise<PubState> {
  const w = W(String(f.get("slug")));
  if (!w) return { error: "მოსაწვევი ვერ მოიძებნა" };
  const status = String(f.get("status")) as RsvpStatus;
  if (!["yes", "no", "maybe"].includes(status)) return { error: "აირჩიეთ პასუხი" };
  const note = String(f.get("note") || "").trim().slice(0, 500);
  const count = Number(f.get("count") || 1);
  const gt = String(f.get("g") || "");
  let g: GuestRow | undefined;
  if (gt) g = db.prepare("SELECT * FROM guests WHERE token=? AND wedding_id=?").get(gt, w.id) as GuestRow | undefined;
  else {
    const name = String(f.get("name") || "").trim().slice(0, 120);
    if (name.length < 2) return { error: "შეიყვანეთ სახელი და გვარი" };
    g = db.prepare("SELECT * FROM guests WHERE wedding_id=? AND lower(name)=lower(?) ORDER BY rsvp_locked LIMIT 1").get(w.id, name) as GuestRow | undefined;
    if (!g) {
      const r = db.prepare("INSERT INTO guests(wedding_id,name,source,plus_ones,token) VALUES(?,?,'public',?,?)").run(w.id, name, Math.max(0, Math.min(10, count - 1)), token(12));
      g = db.prepare("SELECT * FROM guests WHERE id=?").get(r.lastInsertRowid) as GuestRow;
    }
  }
  if (!g) return { error: "სტუმარი ვერ მოიძებნა" };
  const res = setRsvp(g, w.rsvp_deadline, status, count, note);
  if (!res.ok) return { error: res.error };
  revalidatePath(`/w/${w.slug}`);
  return { ok: status === "yes" ? "გმადლობთ! გელოდებით ❤️" : status === "no" ? "გმადლობთ პასუხისთვის 🤍" : "კარგი! როცა გადაწყვეტთ, ისევ შეგიძლიათ უპასუხოთ." };
}

export async function submitWish(_: PubState, f: FormData): Promise<PubState> {
  const w = W(String(f.get("slug")));
  if (!w) return { error: "მოსაწვევი ვერ მოიძებნა" };
  const name = String(f.get("name") || "").trim().slice(0, 80), message = String(f.get("message") || "").trim().slice(0, 1000);
  if (!name || !message) return { error: "შეავსეთ ორივე ველი" };
  const recent = db.prepare("SELECT COUNT(*) n FROM wishes WHERE wedding_id=? AND created_at > datetime('now','-1 minute')").get(w.id) as { n: number };
  if (recent.n > 20) return { error: "სცადეთ ცოტა ხანში" };
  db.prepare("INSERT INTO wishes(wedding_id,name,message) VALUES(?,?,?)").run(w.id, name, message);
  revalidatePath(`/w/${w.slug}`);
  return { ok: "მადლობა მილოცვისთვის! 💐" };
}

export async function unlockInvitation(_: PubState, f: FormData): Promise<PubState> {
  const slug = String(f.get("slug"));
  const w = W(slug);
  if (!w?.password || String(f.get("password")) !== w.password) return { error: "პაროლი არასწორია" };
  (await cookies()).set(`inv_${w.id}`, "1", { httpOnly: true, path: `/w/${slug}`, maxAge: 60 * 86400, sameSite: "lax" });
  revalidatePath(`/w/${slug}`);
  return { ok: "1" };
}

export async function findTable(slug: string, q: string) {
  const w = W(slug);
  if (!w || q.trim().length < 2) return [];
  return db.prepare("SELECT g.name, t.name tname FROM guests g JOIN tables t ON t.id=g.table_id WHERE g.wedding_id=? AND g.name LIKE ? AND g.rsvp!='no' LIMIT 8")
    .all(w.id, `%${q.trim()}%`) as { name: string; tname: string }[];
}
