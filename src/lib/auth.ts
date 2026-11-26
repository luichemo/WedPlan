import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { token } from "./util";

export type User = { id: number; email: string; name: string };
export type Wedding = {
  id: number; slug: string; partner1: string; partner2: string; date: string | null; time: string | null;
  venue: string | null; city: string | null; map_url: string | null; budget_total: number;
  rsvp_deadline: string | null; theme: string; content: string; published: number; password: string | null;
  photos_enabled: number; photos_auto: number;
};
const COOKIE = "wp_session";

export async function createSession(userId: number) {
  const t = token(24);
  db.prepare("INSERT INTO sessions(token,user_id,expires_at) VALUES(?,?,?)").run(t, userId, Date.now() + 30 * 864e5);
  (await cookies()).set(COOKIE, t, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 30 * 86400, secure: process.env.NODE_ENV === "production" && !!process.env.APP_URL?.startsWith("https") });
}
export async function destroySession() {
  const c = await cookies();
  const t = c.get(COOKIE)?.value;
  if (t) db.prepare("DELETE FROM sessions WHERE token=?").run(t);
  c.delete(COOKIE);
}
export async function currentUser(): Promise<User | null> {
  const t = (await cookies()).get(COOKIE)?.value;
  if (!t) return null;
  return (db.prepare("SELECT u.id,u.email,u.name FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires_at>?").get(t, Date.now()) as User) ?? null;
}
export async function requireUser() {
  const u = await currentUser();
  if (!u) redirect("/login");
  return u;
}
export function hashPassword(p: string) { return bcrypt.hashSync(p, 10); }
export function checkPassword(p: string, h: string) { return bcrypt.compareSync(p, h); }

/** Accept pending partner invites for this user's email. */
export function claimInvites(user: User) {
  const inv = db.prepare("SELECT wedding_id FROM partner_invites WHERE lower(email)=lower(?)").all(user.email) as { wedding_id: number }[];
  for (const i of inv) {
    db.prepare("INSERT OR IGNORE INTO members(wedding_id,user_id,role) VALUES(?,?,'partner')").run(i.wedding_id, user.id);
    db.prepare("DELETE FROM partner_invites WHERE wedding_id=? AND lower(email)=lower(?)").run(i.wedding_id, user.email);
  }
}
export function weddingForUser(userId: number): Wedding | null {
  return (db.prepare("SELECT w.* FROM weddings w JOIN members m ON m.wedding_id=w.id WHERE m.user_id=? ORDER BY w.id LIMIT 1").get(userId) as Wedding) ?? null;
}
export async function requireWedding() {
  const user = await requireUser();
  const w = weddingForUser(user.id);
  if (!w) redirect("/onboarding");
  return { user, w };
}
/** For server actions / route handlers. */
export async function actionWedding() {
  const user = await currentUser();
  if (!user) throw new Error("unauthorized");
  const w = weddingForUser(user.id);
  if (!w) throw new Error("no wedding");
  return { user, w };
}
export const parseJSON = <T,>(s: string | null | undefined, d: T): T => { try { return s ? { ...d, ...JSON.parse(s) } : d; } catch { return d; } };
