import { rpc } from "@/lib/supabase";
import { refresh } from "@/lib/data";

export type PubState = { ok?: string; error?: string } | undefined;
type Answer = { ok?: string; error?: string };

const ERRORS: Record<string, string> = {
  not_found: "მოსაწვევი ვერ მოიძებნა", status: "აირჩიეთ პასუხი", name: "შეიყვანეთ სახელი და გვარი",
  locked: "პასუხი უკვე დაფიქსირებულია. ცვლილებისთვის დაუკავშირდით მასპინძლებს.", deadline: "პასუხის მიღების ვადა ამოიწურა.",
  busy: "სცადეთ ცოტა ხანში", empty: "შეავსეთ ორივე ველი",
};
const THANKS: Record<string, string> = {
  yes: "გმადლობთ! გელოდებით ❤️", no: "გმადლობთ პასუხისთვის 🤍", maybe: "კარგი! როცა გადაწყვეტთ, ისევ შეგიძლიათ უპასუხოთ.",
};
const field = (f: FormData, k: string) => String(f.get(k) || "");

async function send(fn: string, args: Record<string, unknown>, ok: (a: Answer) => string): Promise<PubState> {
  try {
    const a = await rpc<Answer>(fn, args);
    if (a.error) return { error: ERRORS[a.error] || "ვერ გაიგზავნა, სცადეთ ხელახლა" };
    refresh();
    return { ok: ok(a) };
  } catch (e) { return { error: (e as Error).message }; }
}
export const submitRsvp = (_: PubState, f: FormData) => send("submit_rsvp", {
  p_slug: field(f, "slug"), p_token: field(f, "g"), p_name: field(f, "name"), p_status: field(f, "status"), p_count: Number(f.get("count") || 1), p_note: field(f, "note"),
}, (a) => THANKS[a.ok!]);
export const submitWish = (_: PubState, f: FormData) => send("submit_wish", {
  p_slug: field(f, "slug"), p_name: field(f, "name"), p_message: field(f, "message"),
}, () => "მადლობა მილოცვისთვის! 💐");
export const findTable = (slug: string, q: string) => rpc<{ name: string; tname: string }[]>("find_table", { p_slug: slug, p_q: q });
