import { requireWedding } from "@/lib/auth";
import { db } from "@/lib/db";
import { guestsOf } from "@/lib/stats";
import { botUsername, telegramEnabled } from "@/lib/telegram";
import { geDate } from "@/lib/util";
import Composer from "./composer";
import LinkList from "./links";

const AUD: Record<string, string> = { all: "ყველა", pending: "უპასუხოები", yes: "დადასტურებულები", maybe: "„არ ვიცი“" };

export default async function TelegramPage() {
  const { w } = await requireWedding();
  const enabled = telegramEnabled();
  const bot = await botUsername();
  const guests = guestsOf(w.id);
  const linked = guests.filter((g) => g.tg_chat_id);
  const groups = Array.from(new Set(guests.map((g) => g.group_name).filter(Boolean) as string[]));
  const history = db.prepare("SELECT * FROM tg_messages WHERE wedding_id=? ORDER BY id DESC LIMIT 20").all(w.id) as { id: number; text: string; audience: string; sent: number; failed: number; created_at: string }[];

  if (!enabled || !bot) return (
    <div className="space-y-4">
      <h1 className="h1">Telegram</h1>
      <div className="card max-w-2xl space-y-3 text-sm">
        <p className="font-semibold">Telegram ბოტი ჯერ არ არის დაკავშირებული</p>
        <ol className="list-decimal space-y-1 pl-5 text-stone-700">
          <li>Telegram-ში გახსენით <b>@BotFather</b> → <code>/newbot</code> → მიეცით სახელი (მაგ. „ანა & გიორგის ქორწილი“).</li>
          <li>მიღებული ტოკენი ჩაწერეთ <code>.env.local</code>-ში: <code>TELEGRAM_BOT_TOKEN=...</code></li>
          <li>დაამატეთ <code>TELEGRAM_WEBHOOK_SECRET=</code> ნებისმიერი გრძელი შემთხვევითი სტრიქონი.</li>
          <li>გადატვირთეთ სერვერი. ლოკალურად გაუშვით <code>npm run telegram:poll</code>; სერვერზე — „Webhook-ის დაყენება“ ამ გვერდზე.</li>
        </ol>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="h1">Telegram</h1>
        <p className="text-sm text-stone-600">ბოტი: <a className="text-rose-brand" href={`https://t.me/${bot}`} target="_blank">@{bot}</a> · მიბმულია {linked.length} / {guests.length} სტუმარი</p>
      </div>
      <div className="card text-sm text-stone-700">
        <b>როგორ მუშაობს:</b> Telegram-ის ბოტს ადამიანთან პირველი მიწერა არ შეუძლია. ამიტომ ყველა სტუმარს უგზავნით მის პერსონალურ ბოტის ბმულს (ღილაკი „გაზიარება“ ქვემოთ) ან ის ბმულს მოსაწვევზე ნახავს.
        როცა სტუმარი „Start“-ს დააჭერს, ავტომატურად მიებმება და იქვე შეუძლია დაადასტუროს დასწრება. ამის შემდეგ ამ გვერდიდან ყველას ერთად სწერთ.
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3"><Composer audiences={AUD} groups={groups} linked={linked.length} weddingDate={geDate(w.date)} venue={w.venue || ""} webhookNeeded={(process.env.APP_URL || "").startsWith("https://")} /></div>
        <div className="lg:col-span-2"><LinkList bot={bot} guests={guests.filter((g) => !g.tg_chat_id).map((g) => ({ id: g.id, name: g.name, token: g.token }))} names={`${w.partner1} & ${w.partner2}`} /></div>
      </div>
      <div className="card">
        <h2 className="font-semibold">გაგზავნილი შეტყობინებები</h2>
        {history.length === 0 ? <p className="mt-2 text-sm text-stone-500">ჯერ არაფერი გაგზავნილა</p> : (
          <ul className="mt-3 divide-y divide-stone-100 text-sm">
            {history.map((h) => (
              <li key={h.id} className="py-2">
                <div className="flex justify-between text-xs text-stone-500"><span>{AUD[h.audience] || h.audience.replace("group:", "ჯგუფი: ")}</span><span>{h.created_at} · ✓ {h.sent}{h.failed ? ` · ✗ ${h.failed}` : ""}</span></div>
                <p className="mt-1 whitespace-pre-wrap">{h.text}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
