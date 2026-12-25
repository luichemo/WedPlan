import { callFunction } from "@/lib/supabase";
import { refresh } from "@/lib/data";

export type SendState = { ok?: string; error?: string } | undefined;
export type BotStatus = { enabled: boolean; bot: string | null; webhook: boolean; error?: string };

let known: Promise<BotStatus> | null = null;
/** Asked once per visit; `fresh` asks again. */
export function botStatus(fresh = false): Promise<BotStatus> {
  if (!known || fresh) known = callFunction<BotStatus>("telegram", { action: "status" })
    .catch((e) => { known = null; return { enabled: false, bot: null, webhook: false, error: (e as Error).message }; });
  return known;
}

export async function sendBroadcast(_: SendState, f: FormData): Promise<SendState> {
  try {
    const r = await callFunction<{ error?: string; sent: number; failed: number; total: number }>("telegram", {
      action: "broadcast", text: f.get("text"), audience: f.get("audience"), with_rsvp: !!f.get("with_rsvp"), with_link: !!f.get("with_link"),
    });
    if (r.error) return { error: r.error };
    if (r.total === 0) return { error: "ამ ჯგუფში Telegram-ზე მიბმული სტუმარი არ არის" };
    await refresh();
    return { ok: `გაიგზავნა ${r.sent}/${r.total}${r.failed ? ` · ვერ გაიგზავნა ${r.failed}` : ""}` };
  } catch (e) { return { error: (e as Error).message }; }
}

export async function setupWebhook(): Promise<SendState> {
  try {
    const r = await callFunction<BotStatus & { ok?: boolean }>("telegram", { action: "setup" });
    if (!r.ok) return { error: r.error || "ვერ ჩაირთო" };
    await botStatus(true);
    await refresh();
    return { ok: "ბოტი ჩართულია ✓" };
  } catch (e) { return { error: (e as Error).message }; }
}
