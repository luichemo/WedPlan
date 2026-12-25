import { db, serveMember } from "../_shared/env.ts";
import { broadcast, telegramEnabled, tg, webhookSecret, webhookUrl } from "../_shared/bot.ts";

/** Reads the bot's name and remembers it, so the invitation page can link to the bot. */
async function status() {
  if (!telegramEnabled()) {
    await db.from("settings").delete().eq("k", "bot_username");
    return { enabled: false, bot: null, webhook: false };
  }
  try {
    const [me, hook] = await Promise.all([tg<{ username: string }>("getMe"), tg<{ url: string }>("getWebhookInfo")]);
    await db.from("settings").upsert({ k: "bot_username", v: me.username });
    return { enabled: true, bot: me.username, webhook: hook.url === webhookUrl() };
  } catch (e) { return { enabled: true, bot: null, webhook: false, error: (e as Error).message }; }
}

serveMember(async (body, w) => {
  if (body.action === "status") return status();
  if (!telegramEnabled()) return { error: "TELEGRAM_BOT_TOKEN არ არის დაყენებული" };

  if (body.action === "setup") {
    try {
      await tg("setWebhook", { url: webhookUrl(), secret_token: await webhookSecret(), allowed_updates: ["message", "callback_query"] });
      await tg("setMyCommands", { commands: [{ command: "stop", description: "შეტყობინებების გამორთვა" }] });
      return { ok: true, ...await status() };
    } catch (e) { return { error: (e as Error).message }; }
  }

  if (body.action === "broadcast") {
    const text = String(body.text || "").trim();
    if (!text) return { error: "ჩაწერეთ შეტყობინება" };
    if (text.length > 3500) return { error: "შეტყობინება ძალიან გრძელია" };
    return broadcast(w, text, String(body.audience || "all"), !!body.with_rsvp, !!body.with_link);
  }
  return { error: "unknown action" };
});
