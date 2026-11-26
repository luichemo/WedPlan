// Local development: pulls Telegram updates and forwards them to the app's webhook route.
// Usage: npm run telegram:poll   (with the dev server running)
import fs from "fs";
for (const f of [".env.local", ".env"]) if (fs.existsSync(f))
  for (const l of fs.readFileSync(f, "utf8").split("\n")) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }
const T = process.env.TELEGRAM_BOT_TOKEN, S = process.env.TELEGRAM_WEBHOOK_SECRET;
const APP = process.env.POLL_TARGET || "http://localhost:3000";
if (!T || !S) { console.error("Set TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET in .env.local"); process.exit(1); }
const api = (m, b) => fetch(`https://api.telegram.org/bot${T}/${m}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) }).then(r => r.json());
await api("deleteWebhook", {});
console.log("Polling Telegram → " + APP);
let offset = 0;
for (;;) {
  try {
    const r = await api("getUpdates", { offset, timeout: 30 });
    for (const u of r.result || []) {
      offset = u.update_id + 1;
      await fetch(`${APP}/api/telegram/webhook`, { method: "POST", headers: { "content-type": "application/json", "x-telegram-bot-api-secret-token": S }, body: JSON.stringify(u) });
    }
  } catch (e) { console.error(e.message); await new Promise(r => setTimeout(r, 3000)); }
}
