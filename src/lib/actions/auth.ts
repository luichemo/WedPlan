import { OFFLINE, rpc, sb } from "@/lib/supabase";
import { slugify } from "@/lib/util";
import { DEFAULT_CONTENT, DEFAULT_THEME } from "@/lib/content";

export type FormState = { error?: string; ok?: string } | undefined;
const field = (f: FormData, k: string) => String(f.get(k) || "").trim();
const offline = (m: string) => /fetch|network/i.test(m);

export async function register(_: FormState, f: FormData): Promise<FormState> {
  const name = field(f, "name"), email = field(f, "email").toLowerCase(), password = String(f.get("password") || "");
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return { error: "შეავსეთ სახელი და სწორი ელფოსტა" };
  if (password.length < 8) return { error: "პაროლი მინიმუმ 8 სიმბოლო" };
  try {
    if (!await rpc<boolean>("can_register", { p_email: email }))
      return { error: "რეგისტრაცია მხოლოდ მოწვეულებისთვისაა. სთხოვეთ მფლობელს, პარამეტრებში ეს ელფოსტა დაამატოს. თუ უკვე გაქვთ ანგარიში, შედით." };
  } catch (e) { return { error: (e as Error).message }; }
  const { data, error } = await sb.auth.signUp({ email, password, options: { data: { name } } });
  if (error) { console.error(error); return { error: offline(error.message) ? OFFLINE : "რეგისტრაცია ვერ მოხერხდა. სცადეთ ხელახლა." }; }
  if (!data.session) return { error: "ანგარიში შეიქმნა, მაგრამ ელფოსტის დადასტურებაა საჭირო. შეამოწმეთ ფოსტა ან Supabase-ში გამორთეთ „Confirm email“." };
  return { ok: "1" };
}

export async function login(_: FormState, f: FormData): Promise<FormState> {
  const { error } = await sb.auth.signInWithPassword({ email: field(f, "email").toLowerCase(), password: String(f.get("password") || "") });
  if (!error) return { ok: "1" };
  if (offline(error.message)) return { error: OFFLINE };
  if (error.code === "email_not_confirmed") return { error: "ელფოსტა ჯერ არ არის დადასტურებული" };
  return { error: "ელფოსტა ან პაროლი არასწორია" };
}

export const logout = async () => { await sb.auth.signOut({ scope: "local" }); };

export async function createWedding(_: FormState, f: FormData): Promise<FormState> {
  const p1 = field(f, "partner1"), p2 = field(f, "partner2");
  if (!p1 || !p2) return { error: "შეიყვანეთ ორივე სახელი" };
  try {
    const r = await rpc<{ error?: string }>("create_wedding", {
      p_slug: `${slugify(p1)}-${slugify(p2)}`, p_partner1: p1, p_partner2: p2, p_date: field(f, "date") || null, p_time: field(f, "time"),
      p_venue: field(f, "venue"), p_city: field(f, "city"), p_budget: Number(f.get("budget") || 0), p_content: DEFAULT_CONTENT, p_theme: DEFAULT_THEME,
    });
    if (r.error === "exists") return { error: "ეს საიტი უკვე ერთ ქორწილს ემსახურება. სთხოვეთ მფლობელს, პარამეტრებიდან მოგიწვიოთ." };
    if (r.error) return { error: "ვერ შეიქმნა. ხელახლა შედით ანგარიშში." };
    return { ok: "1" };
  } catch (e) { return { error: (e as Error).message }; }
}
