import { createClient } from "@supabase/supabase-js";

export const URL_ = process.env.SUPABASE_URL || "http://127.0.0.1:54321";
const PUB = process.env.SUPABASE_PUBLISHABLE_KEY || "sb_publishable_test";
const SECRET = process.env.SUPABASE_SECRET_KEY || "sb_secret_test";
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(URL_)) throw new Error("ტესტები მხოლოდ ლოკალურ Supabase-ზე ეშვება — ისინი მონაცემებს შლის");

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
export const client = () => createClient(URL_, PUB, opts);
export const admin = createClient(URL_, SECRET, opts);

export async function reset() {
  await admin.from("weddings").delete().gt("id", 0);
  await admin.from("settings").delete().neq("k", "");
  const { data } = await admin.from("profiles").select("id");
  for (const p of data) { const { error } = await admin.auth.admin.deleteUser(p.id); if (error) throw error; }
}
export async function signUp(email, name = "ტესტი") {
  const c = client();
  const { data, error } = await c.auth.signUp({ email, password: "password123", options: { data: { name } } });
  return { c, error, user: data?.user };
}
export async function rpc(c, fn, args) {
  const { data, error } = await c.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.code} ${error.message}`);
  return data;
}
export async function ok(q) { const { data, error } = await q; if (error) throw new Error(`${error.code} ${error.message}`); return data; }

/** Owner with a published wedding. */
export async function setup(extra = {}) {
  await reset();
  const { c } = await signUp("owner@example.com", "მფლობელი");
  const r = await rpc(c, "create_wedding", { p_slug: "ana-giorgi", p_partner1: "ანა", p_partner2: "გიორგი", p_date: "2099-06-19", p_time: "18:00", p_venue: "დარბაზი", p_city: "თბილისი", p_budget: 30000, p_content: {}, p_theme: {} });
  if (r.error) throw new Error(r.error);
  const [w] = await ok(c.from("weddings").update({ published: true, ...extra }).gt("id", 0).select());
  return { owner: c, w };
}
export const guest = async (c, w, g) => (await ok(c.from("guests").insert({ wedding_id: w.id, name: "ნინო", ...g }).select()))[0];
