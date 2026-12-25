import { test } from "node:test";
import assert from "node:assert/strict";
import { admin, client, guest, ok, reset, rpc, setup, signUp } from "./helpers.mjs";

const TABLES = ["profiles", "weddings", "members", "partner_invites", "tables", "guests", "budget_items", "tasks", "wishes", "photos", "tg_messages", "settings"];
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

test("რეგისტრაცია: პირველი მფლობელია, უცხო ვერ შემოდის, მოწვეული შემოდის და წვდომა აქვს", async () => {
  await reset();
  const anon = client();
  assert.equal(await rpc(anon, "can_register", { p_email: "owner@example.com" }), true);
  const { owner, w } = await setup();
  assert.equal(await rpc(anon, "can_register", { p_email: "stranger@example.com" }), false);
  const s = await signUp("stranger@example.com");
  assert.ok(s.error, "უცხოს რეგისტრაცია უნდა ჩავარდეს");

  assert.equal((await rpc(owner, "invite_partner", { p_email: " Partner@Example.com " })).ok, true);
  assert.equal(await rpc(anon, "can_register", { p_email: "PARTNER@example.com" }), true);
  const p = await signUp("Partner@example.com", "პარტნიორი");
  assert.equal(p.error, null);
  assert.equal((await ok(p.c.from("weddings").select("id"))).length, 1);
  assert.equal((await ok(owner.from("partner_invites").select())).length, 0);
  assert.equal((await ok(owner.from("profiles").select())).length, 2);

  // მოხსნილი პარტნიორი ვეღარაფერს ხედავს და ახალ ქორწილს ვერ ქმნის; ხელახლა მოწვევა მუშაობს
  await ok(owner.from("members").delete().eq("user_id", p.user.id));
  assert.equal((await ok(p.c.from("guests").select())).length, 0);
  assert.equal((await ok(p.c.from("weddings").select())).length, 0);
  const again = await rpc(p.c, "create_wedding", { p_slug: "x", p_partner1: "ა", p_partner2: "ბ", p_date: null, p_time: "", p_venue: "", p_city: "", p_budget: 0, p_content: {}, p_theme: {} });
  assert.equal(again.error, "exists");
  await rpc(owner, "invite_partner", { p_email: "partner@example.com" });
  assert.equal((await ok(p.c.from("weddings").select("id")))[0].id, w.id);
  // პარტნიორი მფლობელს ვერ მოხსნის
  await p.c.from("members").delete().eq("role", "owner");
  assert.equal((await ok(owner.from("members").select())).length, 2);
});

test("ერთდროული რეგისტრაცია: მხოლოდ ერთი ხდება მფლობელი", async () => {
  await reset();
  const r = await Promise.all([1, 2, 3, 4].map((i) => signUp(`race${i}@example.com`)));
  assert.equal(r.filter((x) => !x.error).length, 1);
});

test("სტუმარი (anon) ვერცერთ ცხრილს ვერ კითხულობს და ვერ წერს", async () => {
  const { owner, w } = await setup();
  await guest(owner, w, { phone: "599000000" });
  const anon = client();
  for (const t of TABLES) {
    const r = await anon.from(t).select("*");
    assert.ok(r.error, `${t} იკითხება`);
  }
  assert.ok((await anon.from("guests").insert({ wedding_id: w.id, name: "x" })).error);
  assert.ok((await anon.from("weddings").update({ published: false }).eq("id", w.id)).error);
  for (const [fn, a] of [["tg_set_rsvp", { p_guest: 1, p_status: "yes", p_count: 1 }], ["delete_account", {}], ["invite_partner", { p_email: "a@b.ge" }]])
    assert.ok((await anon.rpc(fn, a)).error, `${fn} ღიაა`);
  assert.ok((await owner.rpc("tg_set_rsvp", { p_guest: 1, p_status: "yes", p_count: 1 })).error);
  assert.ok((await owner.from("settings").select()).error);
});

test("მოსაწვევი: მდგომარეობები და რა ჩანს", async () => {
  const { owner, w } = await setup({ published: false });
  const anon = client();
  const g = await guest(owner, w, { name: "ნინო", phone: "599123456", plus_ones: 2 });
  await guest(owner, w, { name: "საიდუმლო სტუმარი" });
  assert.equal((await rpc(anon, "get_invitation", {})).state, "not_found");
  assert.equal((await rpc(anon, "get_invitation", { p_slug: "zzz" })).state, "not_found");
  assert.equal((await rpc(anon, "get_invitation", { p_token: "zzz" })).state, "not_found");
  assert.deepEqual(await rpc(anon, "get_invitation", { p_token: g.token }), { state: "preparing" });
  const pre = await rpc(owner, "get_invitation", { p_slug: w.slug });
  assert.equal(pre.state, "ok"); assert.equal(pre.preview, true);

  await ok(owner.from("weddings").update({ published: true, password: "სიყვარული" }).eq("id", w.id));
  const locked = await rpc(anon, "get_invitation", { p_slug: w.slug });
  assert.deepEqual(locked, { state: "locked", names: "ანა & გიორგი", wrong: false });
  assert.equal((await rpc(anon, "get_invitation", { p_slug: w.slug, p_password: "x" })).wrong, true);
  assert.equal((await rpc(anon, "get_invitation", { p_slug: w.slug, p_password: "სიყვარული" })).state, "ok");

  // წვყვილის ნახვა „გახსნილად“ არ ითვლება, სტუმრის კი ითვლება
  await rpc(owner, "get_invitation", { p_token: g.token });
  assert.equal((await ok(owner.from("guests").select("opened_at").eq("id", g.id)))[0].opened_at, null);
  const inv = await rpc(anon, "get_invitation", { p_token: g.token });
  assert.equal(inv.state, "ok"); assert.equal(inv.guest.name, "ნინო"); assert.equal(inv.w.slug, w.slug);
  assert.ok((await ok(owner.from("guests").select("opened_at").eq("id", g.id)))[0].opened_at);
  const raw = JSON.stringify(inv);
  for (const s of ["599123456", "საიდუმლო", "სიყვარული", "budget"]) assert.ok(!raw.includes(s), `გაჟონა: ${s}`);
});

test("მაგიდის ნომერი მოსაწვევზე ჩანს და პარამეტრით იმალება", async () => {
  const { owner, w } = await setup();
  const [t] = await ok(owner.from("tables").insert({ wedding_id: w.id, name: "მაგიდა 1" }).select());
  const g = await guest(owner, w, { table_id: t.id });
  assert.equal((await rpc(client(), "get_invitation", { p_token: g.token })).guest.table, "მაგიდა 1");
  await ok(owner.from("weddings").update({ content: { show_table: false } }).eq("id", w.id));
  assert.equal((await rpc(client(), "get_invitation", { p_token: g.token })).guest.table, null);
  // მაგიდის წაშლა სტუმარს არ შლის
  await ok(owner.from("tables").delete().eq("id", t.id));
  assert.equal((await ok(owner.from("guests").select("table_id,wedding_id").eq("id", g.id)))[0].table_id, null);
});

test("RSVP: ჩაკეტვა, რაოდენობის ზღვარი, „არ ვიცი“, ვადა, მაგიდის გათავისუფლება", async () => {
  const { owner, w } = await setup();
  const anon = client();
  const send = (a) => rpc(anon, "submit_rsvp", { p_slug: w.slug, p_token: null, p_name: null, p_status: "yes", ...a });
  const row = async (id) => (await ok(owner.from("guests").select().eq("id", id)))[0];

  const g = await guest(owner, w, { plus_ones: 1 });
  assert.equal((await send({ p_token: g.token, p_status: "maybe" })).ok, "maybe");
  assert.equal((await row(g.id)).rsvp_locked, false);
  // ორმაგი დაჭერა: მხოლოდ ერთი პასუხი მიიღება
  const two = await Promise.all([send({ p_token: g.token, p_count: 9, p_note: " ვეგეტარიანელი " }), send({ p_token: g.token, p_status: "no" })]);
  assert.equal(two.filter((x) => x.ok).length, 1); assert.equal(two.find((x) => x.error).error, "locked");

  const g2 = await guest(owner, w, { name: "დათო", plus_ones: 1 });
  await send({ p_token: g2.token, p_count: 9, p_note: "შენიშვნა" });
  let r = await row(g2.id);
  assert.deepEqual([r.rsvp, r.rsvp_count, r.rsvp_locked, r.rsvp_note], ["yes", 2, true, "შენიშვნა"]);

  const [t] = await ok(owner.from("tables").insert({ wedding_id: w.id, name: "1" }).select());
  const g3 = await guest(owner, w, { name: "მარი", table_id: t.id });
  await send({ p_token: g3.token, p_status: "no" });
  assert.equal((await row(g3.id)).table_id, null);

  assert.equal((await send({ p_status: "hack", p_token: g3.token })).error, "status");
  assert.equal((await send({ p_token: "არარსებული" })).error, "not_found");
  assert.equal((await send({ p_name: "ა" })).error, "name");

  // საჯარო ფორმა: არსებულ სტუმარს სახელით პოულობს, ახალს ამატებს
  await guest(owner, w, { name: "გია მაისურაძე" });
  await send({ p_name: "გია მაისურაძე" });
  assert.equal((await ok(owner.from("guests").select().eq("name", "გია მაისურაძე"))).length, 1);
  await send({ p_name: "ახალი სტუმარი", p_count: 4 });
  const [n] = await ok(owner.from("guests").select().eq("name", "ახალი სტუმარი"));
  assert.deepEqual([n.source, n.plus_ones, n.rsvp_count], ["public", 3, 4]);

  await ok(owner.from("weddings").update({ rsvp_deadline: day(-2) }).eq("id", w.id));
  const g4 = await guest(owner, w, { name: "გვიანი" });
  assert.equal((await send({ p_token: g4.token })).error, "deadline");
  assert.equal((await send({ p_name: "კიდევ ერთი" })).error, "deadline");
  assert.equal((await ok(owner.from("guests").select().eq("name", "კიდევ ერთი"))).length, 0);
  await ok(owner.from("weddings").update({ published: false }).eq("id", w.id));
  assert.equal((await send({ p_token: g4.token })).error, "not_found");
});

test("საჯარო RSVP და მილოცვები იზღუდება, თუ ვინმე სპამს აგზავნის", async () => {
  const { w } = await setup();
  const anon = client();
  let last;
  for (let i = 0; i < 21; i++) last = await rpc(anon, "submit_rsvp", { p_slug: w.slug, p_token: null, p_name: `სპამი ${i}`, p_status: "yes" });
  assert.equal(last.error, "busy");
  for (let i = 0; i < 21; i++) last = await rpc(anon, "submit_wish", { p_slug: w.slug, p_name: "x", p_message: "y" });
  assert.equal(last.error, "busy");
});

test("მილოცვა: დამალული აღარ ჩანს", async () => {
  const { owner, w } = await setup();
  const anon = client();
  assert.equal((await rpc(anon, "submit_wish", { p_slug: w.slug, p_name: " ", p_message: "x" })).error, "empty");
  await rpc(anon, "submit_wish", { p_slug: w.slug, p_name: "ლია", p_message: "გილოცავთ <3" });
  assert.deepEqual((await rpc(anon, "get_invitation", { p_slug: w.slug })).wishes, [{ name: "ლია", message: "გილოცავთ <3" }]);
  await ok(owner.from("wishes").update({ hidden: true }).gt("id", 0));
  assert.deepEqual((await rpc(anon, "get_invitation", { p_slug: w.slug })).wishes, []);
});

test("იპოვე მაგიდა: სპეციალური სიმბოლოები მთელ სიას არ ხსნის", async () => {
  const { owner, w } = await setup();
  const [t] = await ok(owner.from("tables").insert({ wedding_id: w.id, name: "მაგიდა 7" }).select());
  await guest(owner, w, { name: "ნინო ბერიძე", table_id: t.id });
  await guest(owner, w, { name: "უმაგიდო ბერიძე" });
  const find = (q) => rpc(client(), "find_table", { p_slug: w.slug, p_q: q });
  assert.deepEqual(await find("ბერი"), [{ name: "ნინო ბერიძე", tname: "მაგიდა 7" }]);
  assert.deepEqual(await find("%%"), []); assert.deepEqual(await find("__"), []); assert.deepEqual(await find("ნ"), []);
});

test("ფოტოები: სტუმარი ტვირთავს, დამტკიცება, ვადა, სხვის საქაღალდეში ვერ წერს", async () => {
  const { owner, w } = await setup({ photos_auto: false });
  const anon = client(), img = new Blob([new Uint8Array(2000)], { type: "image/jpeg" });
  const up = (path, body = img, c = anon, bucket = "moments") => c.storage.from(bucket).upload(path, body, { contentType: body.type });
  const path = `${w.slug}/aaaa-1.jpg`;
  assert.equal((await up(path)).error, null);
  assert.ok((await up(path)).error, "გადაწერა არ უნდა შეიძლებოდეს");
  assert.ok((await up("other-slug/a.jpg")).error);
  assert.ok((await up(`${w.slug}/a.jpg`, img, anon, "gallery")).error);
  assert.ok((await up(`${w.slug}/a.html`, new Blob(["<script>"], { type: "text/html" }))).error);
  assert.deepEqual((await anon.storage.from("moments").list(w.slug)).data, []);
  assert.equal((await rpc(anon, "add_moment", { p_slug: w.slug, p_path: `${w.slug}/none.jpg` })).error, "file");
  assert.deepEqual(await rpc(anon, "add_moment", { p_slug: w.slug, p_path: path, p_uploader: "ლაშა" }), { ok: true, pending: true });
  assert.deepEqual((await rpc(anon, "get_moments", { p_slug: w.slug })).photos, []);
  await ok(owner.from("photos").update({ approved: true }).eq("file", path));
  assert.deepEqual((await rpc(anon, "get_moments", { p_slug: w.slug })).photos, [{ file: path, mime: "image/jpeg" }]);
  assert.equal((await fetch(anon.storage.from("moments").getPublicUrl(path).data.publicUrl)).status, 200);

  await anon.storage.from("moments").remove([path]);
  assert.equal((await fetch(anon.storage.from("moments").getPublicUrl(path).data.publicUrl)).status, 200, "სტუმარი ვერ უნდა შლიდეს");
  assert.equal((await owner.storage.from("moments").remove([path])).data.length, 1);
  assert.equal((await up(`${w.slug}/g.png`, new Blob([new Uint8Array(10)], { type: "image/png" }), owner, "gallery")).error, null);

  await ok(owner.from("weddings").update({ date: day(-13) }).eq("id", w.id));
  assert.equal((await rpc(anon, "get_moments", { p_slug: w.slug })).open, true);
  await ok(owner.from("weddings").update({ date: day(-16) }).eq("id", w.id));
  assert.equal((await rpc(anon, "get_moments", { p_slug: w.slug })).open, false);
  assert.ok((await up(`${w.slug}/late.jpg`)).error);
});

test("ანგარიშის წაშლა: მფლობელი ქორწილს შლის და რეგისტრაცია ისევ იხსნება", async () => {
  const { owner } = await setup();
  await ok(owner.rpc("delete_account"));
  assert.equal((await ok(admin.from("weddings").select())).length, 0);
  assert.equal(await rpc(client(), "can_register", { p_email: "any@example.com" }), true);
});

test("ping მუშაობს", async () => { assert.ok(await rpc(client(), "ping", {})); });
