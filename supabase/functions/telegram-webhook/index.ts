import { json } from "../_shared/env.ts";
import { handleUpdate, telegramEnabled, webhookSecret } from "../_shared/bot.ts";

Deno.serve(async (req) => {
  if (!telegramEnabled() || req.headers.get("x-telegram-bot-api-secret-token") !== await webhookSecret()) return json({ ok: false }, 401);
  // Always 200 after this point: otherwise Telegram keeps resending the same update.
  try { await handleUpdate(await req.json()); } catch (e) { console.error("telegram update failed", e); }
  return json({ ok: true });
});
