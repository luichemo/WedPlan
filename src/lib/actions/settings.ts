import { must, rpc, sb } from "@/lib/supabase";
import { mutate } from "@/lib/data";
import { wedding } from "@/lib/session";

export const invitePartner = (f: FormData) => mutate(async () => {
  const r = await rpc<{ error?: string }>("invite_partner", { p_email: String(f.get("email") || "") });
  if (r.error) throw new Error("შეამოწმეთ ელფოსტა");
});
export const removeMember = (userId: string) => mutate(() => must(sb.from("members").delete().eq("wedding_id", wedding().id).eq("user_id", userId)));
export const cancelInvite = (email: string) => mutate(() => must(sb.from("partner_invites").delete().eq("wedding_id", wedding().id).eq("email", email)));

export async function deleteAccount(owner: boolean) {
  if (owner) {
    const { slug } = wedding();
    for (const bucket of ["gallery", "moments"]) for (;;) {
      const files = await must(sb.storage.from(bucket).list(slug, { limit: 100 }));
      if (!files.length) break;
      const gone = await must(sb.storage.from(bucket).remove(files.map((x) => `${slug}/${x.name}`)));
      if (!gone.length) break;
    }
  }
  await rpc("delete_account");
  await sb.auth.signOut({ scope: "local" });
}
