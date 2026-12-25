import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

/** New key dictionaries first, legacy names as a fallback. */
function key(dict: string, legacy: string): string {
  try {
    const all = JSON.parse(Deno.env.get(dict) || "{}") as Record<string, string>;
    const v = all.default ?? Object.values(all)[0];
    if (v) return v;
  } catch { /* fall through */ }
  return Deno.env.get(legacy) || "";
}

/** Full-access client. Never return its raw rows to a guest. */
export const db: SupabaseClient = createClient(
  Deno.env.get("SUPABASE_URL")!, key("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY"),
  { auth: { persistSession: false, autoRefreshToken: false } },
);

/** Public address of the site, e.g. https://name.github.io/WedPlan */
export const siteUrl = () => (Deno.env.get("SITE_URL") || "").replace(/\/+$/, "");

export type Wedding = {
  id: number; slug: string; partner1: string; partner2: string; date: string | null; time: string | null;
  venue: string | null; city: string | null; rsvp_deadline: string | null;
};
export type Guest = {
  id: number; wedding_id: number; name: string; group_name: string | null; plus_ones: number;
  rsvp: string; rsvp_locked: boolean; token: string; tg_chat_id: string | null;
};

const CORS = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, x-client-info, apikey, content-type",
  "access-control-allow-methods": "POST, OPTIONS",
};
export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json" } });

/** Wedding of the signed-in user, or null when the caller isn't a member. */
async function memberWedding(req: Request): Promise<Wedding | null> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data } = await db.auth.getUser(token);
  if (!data.user) return null;
  const { data: m } = await db.from("members").select("weddings(*)").eq("user_id", data.user.id).limit(1).maybeSingle();
  return (m?.weddings as unknown as Wedding) ?? null;
}

/** Endpoint for the dashboard: handles CORS, sign-in and errors. */
export const serveMember = (fn: (body: Record<string, unknown>, w: Wedding) => Promise<unknown>) =>
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    try {
      const w = await memberWedding(req);
      if (!w) return json({ error: "unauthorized" }, 401);
      return json(await fn(await req.json().catch(() => ({})), w));
    } catch (e) {
      console.error(e);
      return json({ error: "დროებითი შეცდომა. სცადეთ მოგვიანებით." }, 500);
    }
  });
