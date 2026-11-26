"use server";
import { revalidatePath } from "next/cache";
import { actionWedding } from "@/lib/auth";
import { broadcast, tg, telegramEnabled, type Audience } from "@/lib/telegram";
import { baseUrl } from "@/lib/util";

export type SendState = { ok?: string; error?: string } | undefined;

export async function sendBroadcast(_: SendState, f: FormData): Promise<SendState> {
  const { w } = await actionWedding();
  if (!telegramEnabled()) return { error: "TELEGRAM_BOT_TOKEN არ არის დაყენებული" };
  const text = String(f.get("text") || "").trim();
  if (!text) return { error: "ჩაწერეთ შეტყობინება" };
  if (text.length > 3500) return { error: "შეტყობინება ძალიან გრძელია" };
  const r = await broadcast(w, text, String(f.get("audience") || "all") as Audience, !!f.get("with_rsvp"), !!f.get("with_link"));
  revalidatePath("/dashboard/telegram");
  if (r.total === 0) return { error: "ამ ჯგუფში Telegram-ზე მიბმული სტუმარი არ არის" };
  return { ok: `გაიგზავნა ${r.sent}/${r.total}${r.failed ? ` · ვერ გაიგზავნა ${r.failed}` : ""}` };
}

export async function setupWebhook(): Promise<SendState> {
  await actionWedding();
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!telegramEnabled() || !secret) return { error: "საჭიროა TELEGRAM_BOT_TOKEN და TELEGRAM_WEBHOOK_SECRET" };
  if (!baseUrl().startsWith("https://")) return { error: "Webhook-ს სჭირდება საჯარო https APP_URL. ლოკალურად გამოიყენეთ npm run telegram:poll" };
  try {
    await tg("setWebhook", { url: `${baseUrl()}/api/telegram/webhook`, secret_token: secret, allowed_updates: ["message", "callback_query"] });
    await tg("setMyCommands", { commands: [{ command: "stop", description: "შეტყობინებების გამორთვა" }] });
    return { ok: "Webhook დაყენებულია ✓" };
  } catch (e) { return { error: String((e as Error).message) }; }
}
