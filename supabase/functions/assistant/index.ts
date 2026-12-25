import { serveMember } from "../_shared/env.ts";

const API = () => Deno.env.get("ANTHROPIC_API") || "https://api.anthropic.com"; // overridden in tests
type Msg = { role: "user" | "assistant"; content: string };

/** Only adds the API key: the wedding data comes from the dashboard, which already has it under the user's own access. */
serveMember(async (body) => {
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key || body.action === "status") return { ai: !!key };

  const messages = (Array.isArray(body.messages) ? body.messages as Msg[] : [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && m.content)
    .map((m) => ({ role: m.role, content: String(m.content).slice(0, 2000) })).slice(-12);
  while (messages[0]?.role === "assistant") messages.shift();
  if (messages.at(-1)?.role !== "user") return { ai: true, error: "empty" };

  const r = await fetch(`${API()}/v1/messages`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2026-10-21" },
    body: JSON.stringify({
      model: Deno.env.get("ANTHROPIC_MODEL") || "claude-sonnet-5-6",
      max_tokens: 4000, // includes the model's thinking
      output_config: { effort: "low" },
      system: `შენ ხარ ქორწილის დაგეგმვის ასისტენტი. უპასუხე ქართულად, მოკლედ და კონკრეტულად, მხოლოდ ქვემოთ მოცემული მონაცემების საფუძველზე. მონაცემებს ვერ ცვლი — თუ რამე უნდა შეიცვალოს, უთხარი რომელ გვერდზე გააკეთოს.\n\n${String(body.data || "").slice(0, 20000)}`,
      messages,
    }),
  });
  const j = await r.json();
  if (!r.ok) { console.error("anthropic", r.status, j?.error?.message); return { ai: true, error: "api" }; }
  const text = (j.content as { type: string; text?: string }[]).map((c) => (c.type === "text" ? c.text : "")).join("").trim();
  return text ? { ai: true, text } : { ai: true, error: "empty" };
});
