"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { actionWedding, claimInvites, destroySession } from "@/lib/auth";

export async function invitePartner(f: FormData) {
  const { w } = await actionWedding();
  const email = String(f.get("email") || "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return;
  db.prepare("INSERT OR IGNORE INTO partner_invites(wedding_id,email) VALUES(?,?)").run(w.id, email);
  const u = db.prepare("SELECT id,email,name FROM users WHERE email=?").get(email) as { id: number; email: string; name: string } | undefined;
  if (u) claimInvites(u);
  revalidatePath("/dashboard/settings");
}
export async function removeMember(userId: number) {
  const { user, w } = await actionWedding();
  if (userId === user.id) return;
  db.prepare("DELETE FROM members WHERE wedding_id=? AND user_id=? AND role='partner'").run(w.id, userId);
  revalidatePath("/dashboard/settings");
}
export async function cancelInvite(email: string) {
  const { w } = await actionWedding();
  db.prepare("DELETE FROM partner_invites WHERE wedding_id=? AND email=?").run(w.id, email);
  revalidatePath("/dashboard/settings");
}
export async function deleteAccount(f: FormData) {
  const { user, w } = await actionWedding();
  if (String(f.get("confirm")) !== "წაშლა") return;
  const owner = db.prepare("SELECT role FROM members WHERE wedding_id=? AND user_id=?").get(w.id, user.id) as { role: string };
  if (owner.role === "owner") db.prepare("DELETE FROM weddings WHERE id=?").run(w.id);
  db.prepare("DELETE FROM users WHERE id=?").run(user.id);
  await destroySession();
  redirect("/");
}
