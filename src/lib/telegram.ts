import { db } from "./db";
import { baseUrl, geDate } from "./util";
import { setRsvp } from "./rsvp";
import type { GuestRow } from "./stats";
import type { Wedding } from "./auth";

const TOKEN = () => process.env.TELEGRAM_BOT_TOKEN || "";
export const telegramEnabled = () => !!TOKEN();

export async function tg<T = unknown>(method: string, body: Record<string, unknown> = {}): Promise<T> {
  const r = await fetch(`https://api.telegram.org/bot${TOKEN()}/${method}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  const j = await r.json();
  if (!j.ok) throw new Error(j.description || `telegram ${method} failed`);
  return j.result as T;
}

export async function botUsername(): Promise<string | null> {
  if (process.env.TELEGRAM_BOT_USERNAME) return process.env.TELEGRAM_BOT_USERNAME.replace(/^@/, "");
  if (!telegramEnabled()) return null;
  const cached = db.prepare("SELECT v FROM kv WHERE k='bot_username'").get() as { v: string } | undefined;
  if (cached) return cached.v;
  try {
    const me = await tg<{ username: string }>("getMe");
    db.prepare("INSERT OR REPLACE INTO kv(k,v) VALUES('bot_username',?)").run(me.username);
    return me.username;
  } catch { return null; }
}
export const deepLink = (bot: string, guestToken: string) => `https://t.me/${bot}?start=${guestToken}`;
export const inviteUrl = (w: Pick<Wedding, "slug">, g?: Pick<GuestRow, "token">) => `${baseUrl()}/w/${w.slug}${g ? `?g=${g.token}` : ""}`;

const esc = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
const fill = (t: string, g: GuestRow, w: Wedding) =>
  t.replaceAll("{name}", g.name).replaceAll("{date}", geDate(w.date)).replaceAll("{venue}", w.venue || "")
   .replaceAll("{link}", inviteUrl(w, g));

// Telegram rejects button URLs pointing at localhost/127.x ("Wrong HTTP URL"), which would make the
// whole message fail. In local dev we simply drop link buttons; callback buttons keep working.
const linkable = (url: string) => !/^https?:\/\/(localhost|127\.|0\.0\.0\.0)/i.test(url);
const linkBtn = (text: string, url: string) => (linkable(url) ? [{ text, url }] : []);
const linkKeyboard = (text: string, url: string) => (linkable(url) ? { inline_keyboard: [[{ text, url }]] } : undefined);

function rsvpKeyboard(g: GuestRow) {
  return { inline_keyboard: [[
    { text: "✅ მოვალ", callback_data: `r:${g.id}:yes` },
    { text: "❌ ვერ მოვალ", callback_data: `r:${g.id}:no` },
  ], [{ text: "🤔 ჯერ ვერ ვიცი", callback_data: `r:${g.id}:maybe` }, ...linkBtn("💌 მოსაწვევი", inviteUrl({ slug: wSlug(g) }, g))]] };
}
function wSlug(g: GuestRow) { return (db.prepare("SELECT w.slug FROM weddings w JOIN guests g ON g.wedding_id=w.id WHERE g.id=?").get(g.id) as { slug: string }).slug; }

type Update = {
  message?: { chat: { id: number; username?: string }; text?: string; from?: { username?: string } };
  callback_query?: { id: string; data?: string; from: { id: number }; message?: { chat: { id: number }; message_id: number } };
};

export async function handleUpdate(u: Update) {
  if (u.message?.text) {
    const chatId = String(u.message.chat.id);
    const text = u.message.text.trim();
    const m = text.match(/^\/start\s+([A-Za-z0-9_-]{8,64})$/);
    if (m) {
      const g = db.prepare("SELECT * FROM guests WHERE token=?").get(m[1]) as GuestRow | undefined;
      if (!g) return tg("sendMessage", { chat_id: chatId, text: "ბმული ვერ მოიძებნა. სთხოვეთ მასპინძლებს ახალი ბმული." });
      const w = db.prepare("SELECT * FROM weddings WHERE id=?").get(g.wedding_id) as Wedding;
      db.prepare("UPDATE guests SET tg_chat_id=?, tg_username=? WHERE id=?").run(chatId, u.message.from?.username || null, g.id);
      const head = `გამარჯობა, <b>${esc(g.name)}</b>! 💍\n\n<b>${esc(w.partner1)} & ${esc(w.partner2)}</b> გეპატიჟებიან ქორწილში` +
        (w.date ? `\n📅 ${geDate(w.date)}${w.time ? `, ${w.time}` : ""}` : "") + (w.venue ? `\n📍 ${esc(w.venue)}${w.city ? `, ${esc(w.city)}` : ""}` : "") +
        `\n\nამ ჩატში მიიღებთ ქორწილთან დაკავშირებულ სიახლეებს.`;
      const status = g.rsvp_locked ? `\n\nთქვენი პასუხი: <b>${g.rsvp === "yes" ? "მოვალ ✅" : "ვერ მოვალ ❌"}</b>` : "\n\nგთხოვთ, დაადასტუროთ დასწრება:";
      return tg("sendMessage", { chat_id: chatId, text: head + status, parse_mode: "HTML",
        reply_markup: g.rsvp_locked ? linkKeyboard("💌 მოსაწვევის ნახვა", inviteUrl(w, g)) : rsvpKeyboard(g) });
    }
    if (text === "/stop") {
      db.prepare("UPDATE guests SET tg_chat_id=NULL WHERE tg_chat_id=?").run(chatId);
      return tg("sendMessage", { chat_id: chatId, text: "შეტყობინებები გამოირთო. ხელახლა ჩასართავად გახსენით მოსაწვევის ბმული." });
    }
    return tg("sendMessage", { chat_id: chatId, text: "ამ ბოტში შესასვლელად გამოიყენეთ მოსაწვევში მოცემული Telegram ბმული." });
  }

  const cq = u.callback_query;
  if (cq?.data) {
    const chatId = String(cq.from.id);
    const [kind, gid, val] = cq.data.split(":");
    const g = db.prepare("SELECT * FROM guests WHERE id=? AND tg_chat_id=?").get(Number(gid), chatId) as GuestRow | undefined;
    if (!g) return tg("answerCallbackQuery", { callback_query_id: cq.id, text: "სტუმარი ვერ მოიძებნა" });
    const w = db.prepare("SELECT * FROM weddings WHERE id=?").get(g.wedding_id) as Wedding;
    const edit = (text: string, markup?: object) => cq.message && tg("editMessageText", {
      chat_id: cq.message.chat.id, message_id: cq.message.message_id, text, parse_mode: "HTML", reply_markup: markup,
    }).catch(() => {});

    if (kind === "r" && val === "yes" && g.plus_ones > 0) {
      const max = 1 + g.plus_ones;
      const row = Array.from({ length: max }, (_, i) => ({ text: String(i + 1), callback_data: `c:${g.id}:${i + 1}` }));
      await tg("answerCallbackQuery", { callback_query_id: cq.id });
      return edit(`რამდენი ადამიანი მოხვალთ (თქვენი ჩათვლით)?`, { inline_keyboard: [row] });
    }
    const status = kind === "c" ? "yes" : (val as "yes" | "no" | "maybe");
    const count = kind === "c" ? Number(val) : 1;
    const res = setRsvp(g, w.rsvp_deadline, status, count);
    await tg("answerCallbackQuery", { callback_query_id: cq.id, text: res.ok ? "პასუხი მიღებულია 🙏" : res.error, show_alert: !res.ok });
    if (!res.ok) return;
    const msg = status === "yes" ? `გმადლობთ! გელოდებით ❤️${count > 1 ? ` (${count} ადამიანი)` : ""}` : status === "no" ? "გმადლობთ პასუხისთვის. ვწუხვართ, რომ ვერ შეძლებთ 🤍" : "კარგი! როცა გადაწყვეტთ, ისევ დააჭირეთ ღილაკს.";
    return edit(msg, status === "maybe" ? rsvpKeyboard(g) : linkKeyboard("💌 მოსაწვევის ნახვა", inviteUrl(w, g)));
  }
}

export type Audience = "all" | "pending" | "yes" | "maybe" | `group:${string}`;
export function audienceGuests(wid: number, aud: Audience) {
  const all = db.prepare("SELECT * FROM guests WHERE wedding_id=? AND tg_chat_id IS NOT NULL").all(wid) as GuestRow[];
  if (aud === "all") return all;
  if (aud === "pending") return all.filter((g) => g.rsvp === "pending" || g.rsvp === "maybe");
  if (aud === "yes" || aud === "maybe") return all.filter((g) => g.rsvp === aud);
  if (aud.startsWith("group:")) return all.filter((g) => g.group_name === aud.slice(6));
  return [];
}

export async function broadcast(w: Wedding, text: string, aud: Audience, withRsvp: boolean, withLink: boolean) {
  const list = audienceGuests(w.id, aud);
  let sent = 0, failed = 0;
  for (const g of list) {
    try {
      const kb = withRsvp && !g.rsvp_locked ? rsvpKeyboard(g) : withLink ? linkKeyboard("💌 მოსაწვევის ნახვა", inviteUrl(w, g)) : undefined;
      await tg("sendMessage", { chat_id: g.tg_chat_id, text: esc(fill(text, g, w)), parse_mode: "HTML", reply_markup: kb });
      sent++;
    } catch (e) {
      failed++;
      if (String(e).includes("blocked")) db.prepare("UPDATE guests SET tg_chat_id=NULL WHERE id=?").run(g.id);
    }
    await new Promise((r) => setTimeout(r, 40)); // stay under Telegram's ~30 msg/sec
  }
  db.prepare("INSERT INTO tg_messages(wedding_id,text,audience,with_rsvp,sent,failed) VALUES(?,?,?,?,?,?)").run(w.id, text, aud, withRsvp ? 1 : 0, sent, failed);
  return { sent, failed, total: list.length };
}
