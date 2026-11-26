"use server";
import { actionWedding } from "@/lib/auth";
import { ask, type Msg } from "@/lib/assistant";

export async function askAssistant(history: Msg[]): Promise<string> {
  const { w } = await actionWedding();
  const clean = history.filter((m) => (m.role === "user" || m.role === "assistant") && m.content).map((m) => ({ role: m.role, content: String(m.content).slice(0, 2000) }));
  try { return await ask(w, clean); } catch (e) { console.error(e); return "ასისტენტი დროებით მიუწვდომელია. სცადეთ მოგვიანებით."; }
}
