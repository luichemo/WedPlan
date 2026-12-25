import { db, siteUrl, type Guest, type Wedding } from "./env.ts";

const TOKEN = () => Deno.env.get("TELEGRAM_BOT_TOKEN") || "";
const API = () => Deno.env.get("TELEGRAM_API") || "https://api.telegram.org"; // overridden in tests
export const telegramEnabled = () => !!TOKEN();

export async function tg<T = unknown>(method: string, body: Record<string, unknown> = {}): Promise<T> {
  const r = await fetch(`${API()}/bot${TOKEN()}/${method}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!j.ok) throw new Error(j.description || `telegram ${method} failed`);
  return j.result as T;
}

/** Secret that Telegram sends with every update. Derived from the bot token, so there is nothing extra to set up. */
export async function webhookSecret(): Promise<string> {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`wedplan:${TOKEN()}`));
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, "0")).join("");
}
export const webhookUrl = () => `${Deno.env.get("SUPABASE_URL")}/functions/v1/telegram-webhook`;

const MONTHS = ["იანვარი", "თებერვალი", "მარტი", "აპრილი", "მაისი", "ივნისი", "ივლისი", "აგვისტო", "სექტემბერი", "ოქტომბერი", "ნოემბერი", "დეკემბერი"];
const geDate = (d: string | null) => {
  if (!d) return "";
  const [y, m, day] = d.split("-").map(Number);
  return `${day} ${MONTHS[m - 1]} ${y}`;
};
const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
const inviteUrl = (g: Guest) => `${siteUrl()}/w/?g=${g.token}`;
const fill = (t: string, g: Guest, w: Wedding) =>
  t.replaceAll("{name}", g.name).replaceAll("{date}", geDate(w.date)).replaceAll("{venue}", w.venue || "").replaceAll("{link}", inviteUrl(g));

// Telegram rejects the whole message when a button has a non-public URL, so link buttons need https.
const linkRow = (text: string, g: Guest) => (siteUrl().startsWith("https://") ? [{ text, url: inviteUrl(g) }] : []);
const linkKeyboard = (g: Guest) => {
  const row = linkRow("💌 მოსაწვევის ნახვა", g);
  return row.length ? { inline_keyboard: [row] } : undefined;
};
const rsvpKeyboard = (g: Guest) => ({
  inline_keyboard: [
    [{ text: "✅ მოვალ", callback_data: `r:${g.id}:yes` }, { text: "❌ ვერ მოვალ", callback_data: `r:${g.id}:no` }],
    [{ text: "🤔 ჯერ ვერ ვიცი", callback_data: `r:${g.id}:maybe` }, ...linkRow("💌 მოსაწვევი", g)],
  ],
});
const countKeyboard = (g: Guest) => {
  const all = Array.from({ length: 1 + g.plus_ones }, (_, i) => ({ text: String(i + 1), callback_data: `c:${g.id}:${i + 1}` }));
  const rows = [];
  for (let i = 0; i < all.length; i += 6) rows.push(all.slice(i, i + 6));
  return { inline_keyboard: rows };
};

const RSVP_ERROR: Record<string, string> = {
  locked: "პასუხი უკვე დაფიქსირებულია. ცვლილებისთვის დაუკავშირდით მასპინძლებს.",
  deadline: "პასუხის მიღების ვადა ამოიწურა.",
};

type Update = {
  message?: { chat: { id: number }; text?: string; from?: { username?: string } };
  callback_query?: { id: string; data?: string; from: { id: number }; message?: { chat: { id: number }; message_id: number } };
};
const weddingOf = async (g: Guest) => (await db.from("weddings").select("*").eq("id", g.wedding_id).single()).data as Wedding;

async function onMessage(chatId: string, text: string, username?: string) {
  const say = (t: string, extra: Record<string, unknown> = {}) => tg("sendMessage", { chat_id: chatId, text: t, ...extra });
  const start = text.match(/^\/start\s+([A-Za-z0-9_-]{8,64})$/);
  if (start) {
    const { data: g } = await db.from("guests").update({ tg_chat_id: chatId, tg_username: username || null })
      .eq("token", start[1]).select("*").maybeSingle<Guest>();
    if (!g) return say("ბმული ვერ მოიძებნა. სთხოვეთ მასპინძლებს ახალი ბმული.");
    const w = await weddingOf(g);
    const head = `გამარჯობა, <b>${esc(g.name)}</b>! 💍\n\n<b>${esc(`${w.partner1} & ${w.partner2}`)}</b> გეპატიჟებიან ქორწილში` +
      (w.date ? `\n📅 ${geDate(w.date)}${w.time ? `, ${w.time}` : ""}` : "") +
      (w.venue ? `\n📍 ${esc(w.venue)}${w.city ? `, ${esc(w.city)}` : ""}` : "") +
      `\n\nამ ჩატში მიიღებთ ქორწილთან დაკავშირებულ სიახლეებს.`;
    const status = g.rsvp_locked ? `\n\nთქვენი პასუხი: <b>${g.rsvp === "yes" ? "მოვალ ✅" : "ვერ მოვალ ❌"}</b>` : "\n\nგთხოვთ, დაადასტუროთ დასწრება:";
    return say(head + status, { parse_mode: "HTML", reply_markup: g.rsvp_locked ? linkKeyboard(g) : rsvpKeyboard(g) });
  }
  if (text === "/stop") {
    await db.from("guests").update({ tg_chat_id: null }).eq("tg_chat_id", chatId);
    return say("შეტყობინებები გამოირთო. ხელახლა ჩასართავად გახსენით მოსაწვევის ბმული.");
  }
  return say("ამ ბოტში შესასვლელად გამოიყენეთ მოსაწვევში მოცემული Telegram ბმული.");
}

async function onButton(cq: NonNullable<Update["callback_query"]>) {
  const answer = (text?: string, alert = false) => tg("answerCallbackQuery", { callback_query_id: cq.id, text, show_alert: alert });
  const [kind, gid, val] = (cq.data || "").split(":");
  const { data: g } = await db.from("guests").select("*").eq("id", Number(gid) || 0).eq("tg_chat_id", String(cq.from.id)).maybeSingle<Guest>();
  if (!g) return answer("სტუმარი ვერ მოიძებნა");
  const edit = (text: string, markup?: object) => cq.message && tg("editMessageText", {
    chat_id: cq.message.chat.id, message_id: cq.message.message_id, text, parse_mode: "HTML", reply_markup: markup,
  }).catch(() => {});

  if (kind === "r" && val === "yes" && g.plus_ones > 0 && !g.rsvp_locked) {
    await answer();
    return edit("რამდენი ადამიანი მოხვალთ (თქვენი ჩათვლით)?", countKeyboard(g));
  }
  const status = kind === "c" ? "yes" : val;
  const count = kind === "c" ? Number(val) || 1 : 1;
  const { data: res, error } = await db.rpc("tg_set_rsvp", { p_guest: g.id, p_status: status, p_count: count });
  const code = error ? "failed" : (res as { error: string | null }).error;
  await answer(code ? RSVP_ERROR[code] || "ვერ შევინახეთ, სცადეთ ხელახლა." : "პასუხი მიღებულია 🙏", !!code);
  if (code) return;
  const msg = status === "yes" ? `გმადლობთ! გელოდებით ❤️${count > 1 ? ` (${count} ადამიანი)` : ""}`
    : status === "no" ? "გმადლობთ პასუხისთვის. ვწუხვართ, რომ ვერ შეძლებთ 🤍" : "კარგი! როცა გადაწყვეტთ, ისევ დააჭირეთ ღილაკს.";
  return edit(msg, status === "maybe" ? rsvpKeyboard(g) : linkKeyboard(g));
}

export async function handleUpdate(u: Update) {
  if (u.message?.text) return onMessage(String(u.message.chat.id), u.message.text.trim(), u.message.from?.username);
  if (u.callback_query?.data) return onButton(u.callback_query);
}

function inAudience(g: Guest, aud: string) {
  if (aud === "all") return true;
  if (aud === "pending") return g.rsvp === "pending" || g.rsvp === "maybe";
  if (aud === "yes" || aud === "maybe") return g.rsvp === aud;
  return aud.startsWith("group:") && g.group_name === aud.slice(6);
}

export async function broadcast(w: Wedding, text: string, aud: string, withRsvp: boolean, withLink: boolean) {
  const { data, error } = await db.from("guests").select("*").eq("wedding_id", w.id).not("tg_chat_id", "is", null).order("id");
  if (error) throw error;
  const list = (data as Guest[]).filter((g) => inAudience(g, aud));
  if (!list.length) return { sent: 0, failed: 0, total: 0 };
  let sent = 0, failed = 0;
  for (const g of list) {
    try {
      const kb = withRsvp && !g.rsvp_locked ? rsvpKeyboard(g) : withLink ? linkKeyboard(g) : undefined;
      await tg("sendMessage", { chat_id: g.tg_chat_id, text: esc(fill(text, g, w)), parse_mode: "HTML", reply_markup: kb });
      sent++;
    } catch (e) {
      failed++;
      console.error("broadcast", g.id, String(e));
      if (String(e).includes("blocked")) await db.from("guests").update({ tg_chat_id: null }).eq("id", g.id);
    }
    await new Promise((r) => setTimeout(r, 40)); // stay under Telegram's ~30 msg/sec
  }
  await db.from("tg_messages").insert({ wedding_id: w.id, text, audience: aud, with_rsvp: withRsvp, sent, failed });
  return { sent, failed, total: list.length };
}
