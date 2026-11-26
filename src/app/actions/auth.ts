"use server";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, destroySession, hashPassword, checkPassword, claimInvites, requireUser } from "@/lib/auth";
import { slugify, shortId } from "@/lib/util";
import { DEFAULT_CONTENT, DEFAULT_THEME } from "@/lib/content";

export type FormState = { error?: string; ok?: string } | undefined;

export async function register(_: FormState, f: FormData): Promise<FormState> {
  const name = String(f.get("name") || "").trim();
  const email = String(f.get("email") || "").trim().toLowerCase();
  const password = String(f.get("password") || "");
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return { error: "შეავსეთ სახელი და სწორი ელფოსტა" };
  if (password.length < 8) return { error: "პაროლი მინიმუმ 8 სიმბოლო" };
  if (db.prepare("SELECT 1 FROM users WHERE email=?").get(email)) return { error: "ეს ელფოსტა უკვე დარეგისტრირებულია" };
  const r = db.prepare("INSERT INTO users(email,name,password_hash) VALUES(?,?,?)").run(email, name, hashPassword(password));
  const user = { id: Number(r.lastInsertRowid), email, name };
  claimInvites(user);
  await createSession(user.id);
  redirect("/dashboard");
}

export async function login(_: FormState, f: FormData): Promise<FormState> {
  const email = String(f.get("email") || "").trim().toLowerCase();
  const u = db.prepare("SELECT * FROM users WHERE email=?").get(email) as { id: number; email: string; name: string; password_hash: string } | undefined;
  if (!u || !checkPassword(String(f.get("password") || ""), u.password_hash)) return { error: "ელფოსტა ან პაროლი არასწორია" };
  claimInvites(u);
  await createSession(u.id);
  redirect("/dashboard");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function createWedding(_: FormState, f: FormData): Promise<FormState> {
  const user = await requireUser();
  const p1 = String(f.get("partner1") || "").trim();
  const p2 = String(f.get("partner2") || "").trim();
  if (!p1 || !p2) return { error: "შეიყვანეთ ორივე სახელი" };
  const slug = `${slugify(p1)}-${slugify(p2)}-${shortId()}`;
  const tx = db.transaction(() => {
    const r = db.prepare("INSERT INTO weddings(slug,partner1,partner2,date,time,venue,city,budget_total,content,theme) VALUES(?,?,?,?,?,?,?,?,?,?)")
      .run(slug, p1, p2, String(f.get("date") || "") || null, String(f.get("time") || "") || null,
        String(f.get("venue") || "") || null, String(f.get("city") || "") || null, Number(f.get("budget") || 0),
        JSON.stringify(DEFAULT_CONTENT), JSON.stringify(DEFAULT_THEME));
    db.prepare("INSERT INTO members(wedding_id,user_id,role) VALUES(?,?,'owner')").run(r.lastInsertRowid, user.id);
  });
  tx();
  redirect("/dashboard");
}
