// Records Telegram/Anthropic calls. GET /_log returns and clears them.
import http from "http";
let log = [], hook = "", blocked = new Set();
http.createServer(async (q, r) => {
  let b = ""; for await (const c of q) b += c; const body = b ? JSON.parse(b) : {};
  const send = (o, s = 200) => { r.writeHead(s, { "content-type": "application/json" }); r.end(JSON.stringify(o)); };
  if (q.url === "/_log") { const l = log; log = []; return send(l); }
  if (q.url === "/_block") { blocked = new Set(body); return send({}); }
  if (q.url.startsWith("/anthropic")) { log.push({ method: "anthropic", version: q.headers["anthropic-version"], body }); return send({ content: [{ type: "thinking", thinking: "" }, { type: "text", text: "პასუხი AI-სგან /dashboard/guests" }] }); }
  const m = q.url.split("/").pop(); log.push({ method: m, body });
  if (m === "getMe") return send({ ok: true, result: { username: "test_wedding_bot" } });
  if (m === "getWebhookInfo") return send({ ok: true, result: { url: hook } });
  if (m === "setWebhook") hook = body.url;
  if (m === "sendMessage" && blocked.has(body.chat_id)) return send({ ok: false, description: "Forbidden: bot was blocked by the user" }, 403);
  if (m === "sendMessage" && /[<>]/.test(body.text.replace(/<\/?b>/g, "")) && body.parse_mode === "HTML") return send({ ok: false, description: "Bad Request: can't parse entities" }, 400);
  send({ ok: true, result: { message_id: 1 } });
}).listen(9200, "127.0.0.1");
