"use client";
import Loading from "@/components/Loading";
import { Head } from "@/components/Page";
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
    <div className="space-y-6">
      <Head title="Telegram" />
      <section className="card max-w-2xl">
        <h2 className="h2">Telegram ბოტი ჯერ არ არის დაკავშირებული</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-soft marker:text-faint">
          <li>Telegram-ში გახსენით <b className="font-medium text-ink">@BotFather</b>, გაუგზავნეთ <code>/newbot</code> და მიეცით სახელი, მაგ. „{w.partner1} & {w.partner2}“</li>
          <li>Supabase-ში გახსენით <b className="font-medium text-ink">Edge Functions → Secrets</b> და დაამატეთ <code>TELEGRAM_BOT_TOKEN</code> მიღებული ტოკენით</li>
          <li>დაბრუნდით აქ, დააჭირეთ „შემოწმებას“ და შემდეგ „ბოტის ჩართვას“</li>
        </ol>
        {tg.error && <p role="alert" className="mt-4 text-sm text-bad">{tg.enabled ? `Telegram-მა ტოკენი არ მიიღო: ${tg.error}` : tg.error}</p>}
        <button className="btn mt-5" onClick={async () => { await botStatus(true); await refresh(); }}>შემოწმება</button>
      </section>
    </div>
  );

  return (
    <div className="space-y-6">
      <Head title="Telegram" sub={<>ბოტი <a className="link" href={`https://t.me/${bot}`} target="_blank">@{bot}</a> · მიბმულია {linked.length} / {guests.length} სტუმარი</>} />
      <p className="note">Telegram-ის ბოტს ადამიანთან პირველი მიწერა არ შეუძლია. ამიტომ ყველა სტუმარს უგზავნით მის პერსონალურ ბმულს ღილაკით „გაზიარება“, ან ის ბმულს მოსაწვევზე ნახავს.
        როცა სტუმარი „Start“-ს დააჭერს, ავტომატურად მიებმება და იქვე შეუძლია დაადასტუროს დასწრება. ამის შემდეგ ამ გვერდიდან ყველას ერთად სწერთ.</p>
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <Composer audiences={AUD} groups={groups} linked={linked.length} weddingDate={geDate(w.date)} venue={w.venue || ""} webhookNeeded={!tg.webhook} />
        <LinkList bot={bot} guests={guests.filter((g) => !g.tg_chat_id).map((g) => ({ id: g.id, name: g.name, token: g.token }))} names={`${w.partner1} & ${w.partner2}`} />
      </div>
      <section className="card">
        <h2 className="h2">გაგზავნილი შეტყობინებები</h2>
        {history.length === 0 ? <p className="mt-2 text-sm text-soft">ჯერ არაფერი გაგზავნილა</p> : (
          <ul className="mt-2 divide-y divide-line text-sm">
            {history.map((h) => (
              <li key={h.id} className="py-3">
                <div className="num flex flex-wrap justify-between gap-x-4 text-[13px] text-faint"><span>{AUD[h.audience] || h.audience.replace("group:", "ჯგუფი: ")}</span><span>{geTime(h.created_at)} · გაიგზავნა {h.sent}{h.failed ? <span className="text-bad"> · ვერ გაიგზავნა {h.failed}</span> : null}</span></div>
                <p className="mt-1 whitespace-pre-wrap leading-6">{h.text}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
