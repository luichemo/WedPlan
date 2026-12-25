// საჭიროა გაშვებული ფუნქციები და ყალბი Telegram (TELEGRAM_API=http://127.0.0.1:9200) — იხ. README.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { URL_, client, guest, ok, rpc, setup, signUp } from "./helpers.mjs";

const TG = process.env.FAKE_TELEGRAM || "http://127.0.0.1:9200";
const BOT = process.env.TELEGRAM_BOT_TOKEN || "111:TEST";
const secret = crypto.createHash("sha256").update(`wedplan:${BOT}`).digest("hex");
const log = () => fetch(`${TG}/_log`).then((r) => r.json());
const sent = async (m) => (await log()).filter((x) => x.method === m).map((x) => x.body);
const hook = (u, s = secret) => fetch(`${URL_}/functions/v1/telegram-webhook`, { method: "POST", headers: { "x-telegram-bot-api-secret-token": s }, body: JSON.stringify(u) });
const say = (id, text) => hook({ message: { chat: { id }, text, from: { username: `u${id}` } } });
const press = (id, data) => hook({ callback_query: { id: "q", data, from: { id }, message: { chat: { id }, message_id: 5 } } });
const call = async (c, fn, body) => { const { data, error } = await c.functions.invoke(fn, { body }); return error ? { status: error.context.status } : data; };
const row = async (c, id) => (await ok(c.from("guests").select().eq("id", id)))[0];

let owner, w;
before(async () => { ({ owner, w } = await setup({ partner1: "ა<b" })); await log(); });

test("webhook სწორი საიდუმლოს გარეშე არ მუშაობს", async () => {
  assert.equal((await hook({}, "wrong")).status, 401);
  assert.equal((await fetch(`${URL_}/functions/v1/telegram-webhook`, { method: "POST", body: "{}" })).status, 401);
});

test("დაფის ფუნქციები მხოლოდ წევრისთვისაა", async () => {
  for (const f of ["telegram", "assistant"]) assert.equal((await call(client(), f, { action: "status" })).status, 401);
  const pre = await fetch(`${URL_}/functions/v1/telegram`, { method: "OPTIONS" });
  assert.equal(pre.status, 204); assert.equal(pre.headers.get("access-control-allow-origin"), "*");
});

test("status და setup: ბოტის სახელი მოსაწვევზე ჩნდება", async () => {
  const g = await guest(owner, w, {});
  assert.equal((await rpc(client(), "get_invitation", { p_token: g.token })).bot, null);
  assert.deepEqual(await call(owner, "telegram", { action: "status" }), { enabled: true, bot: "test_wedding_bot", webhook: false });
  const s = await call(owner, "telegram", { action: "setup" });
  assert.equal(s.ok, true); assert.equal(s.webhook, true);
  const [h] = (await sent("setWebhook"));
  assert.equal(h.secret_token, secret); assert.match(h.url, /\/functions\/v1\/telegram-webhook$/);
  assert.equal((await rpc(client(), "get_invitation", { p_token: g.token })).bot, "test_wedding_bot");
});

test("/start აბამს სტუმარს, ღილაკებით პასუხობს, მეორე პასუხი იკეტება", async () => {
  const g = await guest(owner, w, { name: "ნინო & <დათო>", plus_ones: 7 });
  await log();
  await say(501, "/start wrongtoken123");
  assert.match((await sent("sendMessage"))[0].text, /ბმული ვერ მოიძებნა/);
  await say(501, `/start ${g.token}`);
  const [m] = await sent("sendMessage");
  assert.match(m.text, /ნინო &amp; &lt;დათო&gt;/); assert.match(m.text, /ა&lt;b &amp; გიორგი/); assert.match(m.text, /19 ივნისი 2099, 18:00/);
  assert.equal(m.reply_markup.inline_keyboard[1][1].url, `https://example.github.io/WedPlan/w/?g=${g.token}`);
  assert.equal((await row(owner, g.id)).tg_username, "u501");

  await press(999, `r:${g.id}:no`); // სხვა ჩატი
  assert.equal((await row(owner, g.id)).rsvp, "pending");
  await press(501, `r:${g.id}:maybe`); assert.equal((await row(owner, g.id)).rsvp, "maybe");
  await log();
  await press(501, `r:${g.id}:yes`);
  const [e] = await sent("editMessageText");
  assert.deepEqual(e.reply_markup.inline_keyboard.map((r) => r.length), [6, 2]);
  await press(501, `c:${g.id}:3`);
  let r = await row(owner, g.id); assert.deepEqual([r.rsvp, r.rsvp_count, r.rsvp_locked], ["yes", 3, true]);
  await log();
  await press(501, `r:${g.id}:no`);
  assert.match((await sent("answerCallbackQuery"))[0].text, /უკვე დაფიქსირებულია/);
  assert.equal((await row(owner, g.id)).rsvp, "yes");
  assert.equal((await rpc(client(), "submit_rsvp", { p_slug: w.slug, p_token: g.token, p_name: null, p_status: "no" })).error, "locked");

  await press(501, "junk"); await press(501, `r:${g.id}:hack`); await hook({ edited_message: {} });
  await say(501, "/stop"); assert.equal((await row(owner, g.id)).tg_chat_id, null);
});

test("მასობრივი შეტყობინება: აუდიტორია, ცვლადები, დაბლოკილი ბოტი, ისტორია", async () => {
  await owner.from("guests").delete().gt("id", 0);
  const a = await guest(owner, w, { name: "ანი", tg_chat_id: "601", rsvp: "yes", rsvp_locked: true, group_name: "ოჯახი" });
  await guest(owner, w, { name: "ბექა", tg_chat_id: "602" });
  await guest(owner, w, { name: "უჩატო" });
  await fetch(`${TG}/_block`, { method: "POST", body: JSON.stringify(["602"]) }); await log();
  const send = (b) => call(owner, "telegram", { action: "broadcast", with_rsvp: true, with_link: true, ...b });
  assert.ok((await send({ text: " " })).error);
  assert.deepEqual(await send({ text: "x", audience: "group:კოლეგები" }), { sent: 0, failed: 0, total: 0 });
  assert.deepEqual(await send({ text: "{name}, {date} <3 {link}", audience: "yes" }), { sent: 1, failed: 0, total: 1 });
  const [m] = await sent("sendMessage");
  assert.equal(m.text, `ანი, 19 ივნისი 2099 &lt;3 https://example.github.io/WedPlan/w/?g=${a.token}`);
  assert.equal(m.reply_markup.inline_keyboard[0][0].text, "💌 მოსაწვევის ნახვა"); // უკვე უპასუხა → RSVP ღილაკები აღარ
  assert.deepEqual(await send({ text: "გამარჯობა", audience: "all" }), { sent: 1, failed: 1, total: 2 });
  assert.equal((await ok(owner.from("guests").select().not("tg_chat_id", "is", null))).length, 1);
  assert.equal((await ok(owner.from("tg_messages").select())).length, 2);
  await fetch(`${TG}/_block`, { method: "POST", body: "[]" });
});

test("ასისტენტი", async () => {
  const s = await call(owner, "assistant", { action: "status" });
  if (!s.ai) return;
  await log();
  const r = await call(owner, "assistant", { data: "სტუმარი: 5", messages: [{ role: "assistant", content: "x" }, { role: "user", content: "რამდენი?" }] });
  assert.equal(r.text, "პასუხი AI-სგან /dashboard/guests");
  const [c] = await log();
  assert.equal(c.body.messages.length, 1); assert.match(c.body.system, /სტუმარი: 5/);
});
