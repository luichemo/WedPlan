import { NextRequest, NextResponse } from "next/server";
import { handleUpdate } from "@/lib/telegram";

export async function POST(req: NextRequest) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret)
    return NextResponse.json({ ok: false }, { status: 401 });
  try { await handleUpdate(await req.json()); } catch (e) { console.error("telegram update failed", e); }
  return NextResponse.json({ ok: true });
}
