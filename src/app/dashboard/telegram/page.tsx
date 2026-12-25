"use client";
import Loading from "@/components/Loading";
import { refresh, useQuery } from "@/lib/data";
import { useWedding } from "@/lib/session";
import { must, sb } from "@/lib/supabase";
import { guestsOf } from "@/lib/stats";
import { botStatus } from "@/lib/actions/telegram";
import { geDate, geTime } from "@/lib/util";
import Composer from "./composer";
import LinkList from "./links";

const AUD: Record<string, string> = { all: "ყველა", pending: "უპასუხოები", yes: "დადასტურებულები", maybe: "„არ ვიცი“" };

type Sent = { id: number; text: string; audience: string; sent: number; failed: number; created_at: string };

export default function TelegramPage() {
  const { w } = useWedding();
  const { data, error } = useQuery(async () => {
    const [guests, history, tg] = await Promise.all([
      guestsOf(w.id), must(sb.from("tg_messages").select("*").eq("wedding_id", w.id).order("id", { ascending: false }).limit(20)) as Promise<Sent[]>, botStatus()]);
    return { guests, history, tg };
  });
  if (!data) return <Loading error={error} />;
  const { guests, history, tg } = data;
  const bot = tg.bot;
  const linked = guests.filter((g) => g.tg_chat_id);
  const groups = Array.from(new Set(guests.map((g) => g.group_name).filter(Boolean) as string[]));

  if (!bot) return (
    <div className="space-y-4">
      <h1 className="h1">Telegram</h1>
      <div className="card max-w-2xl space-y-3 text-sm">
        <p className="font-semibold">Telegram ბოტი ჯერ არ არის დაკავშირებული</p>
        <ol className="list-decimal space-y-1 pl-5 text-stone-700">
          <li>Telegram-ში გახსენით <b>@BotFather</b> → <code>/newbot</code> → მიეცით სახელი (მაგ. „ანა & გიორგის ქორწილი“).</li>
          <li>Supabase-ში გახსენით <b>Edge Functions → Secrets</b> და დაამატეთ <code>TELEGRAM_BOT_TOKEN</code> მიღებული ტოკენით.</li>
          <li>დაბრუნდით აქ, დააჭირეთ „შემოწმებას“ და შემდეგ „ბოტის ჩართვას“.</li>
        </ol>
        {tg.error && <p className="text-red-600">{tg.enabled ? `Telegram-მა ტოკენი არ მიიღო: ${tg.error}` : tg.error}</p>}
        <button className="btn-ghost" onClick={async () => { await botStatus(true); await refresh(); }}>შემოწმება</button>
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
        <div className="lg:col-span-3"><Composer audiences={AUD} groups={groups} linked={linked.length} weddingDate={geDate(w.date)} venue={w.venue || ""} webhookNeeded={!tg.webhook} /></div>
        <div className="lg:col-span-2"><LinkList bot={bot} guests={guests.filter((g) => !g.tg_chat_id).map((g) => ({ id: g.id, name: g.name, token: g.token }))} names={`${w.partner1} & ${w.partner2}`} /></div>
      </div>
      <div className="card">
        <h2 className="font-semibold">გაგზავნილი შეტყობინებები</h2>
        {history.length === 0 ? <p className="mt-2 text-sm text-stone-500">ჯერ არაფერი გაგზავნილა</p> : (
          <ul className="mt-3 divide-y divide-stone-100 text-sm">
            {history.map((h) => (
              <li key={h.id} className="py-2">
                <div className="flex justify-between text-xs text-stone-500"><span>{AUD[h.audience] || h.audience.replace("group:", "ჯგუფი: ")}</span><span>{geTime(h.created_at)} · ✓ {h.sent}{h.failed ? ` · ✗ ${h.failed}` : ""}</span></div>
                <p className="mt-1 whitespace-pre-wrap">{h.text}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
