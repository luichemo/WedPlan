"use client";
import { useActionState, useState } from "react";
import { Send } from "lucide-react";
import { sendBroadcast, setupWebhook, type SendState } from "@/lib/actions/telegram";

const TEMPLATES = [
  { name: "მოსაწვევი", rsvp: true, text: "ძვირფასო {name}, სიხარულით გეპატიჟებით ჩვენს ქორწილში.\n\nთარიღი: {date}\nადგილი: {venue}\n\nგთხოვთ, დაადასტუროთ დასწრება ქვემოთ ღილაკით." },
  { name: "შეხსენება", rsvp: true, text: "{name}, შეგახსენებთ: ჯერ არ დაგვიდასტურებიათ, შეძლებთ თუ არა მოსვლას. გთხოვთ, გვიპასუხოთ ღილაკით." },
  { name: "დღით ადრე", rsvp: false, text: "{name}, ხვალ ჩვენი დღეა.\n\nადგილი: {venue}\n\nდეტალები და მარშრუტი მოსაწვევშია. გელოდებით." },
  { name: "მადლობა", rsvp: false, text: "{name}, დიდი მადლობა, რომ ჩვენთან ერთად იყავით. ფოტოებს მალე გაგიზიარებთ." },
];

export default function Composer({ audiences, groups, linked, weddingDate, venue, webhookNeeded }: { audiences: Record<string, string>; groups: string[]; linked: number; weddingDate: string; venue: string; webhookNeeded: boolean }) {
  const [state, action, pending] = useActionState(sendBroadcast, undefined);
  const [wh, whAction, whPending] = useActionState<SendState>(setupWebhook, undefined);
  const [text, setText] = useState(TEMPLATES[0].text);
  const [rsvp, setRsvp] = useState(true);
  const [link, setLink] = useState(true);
  const preview = text.replaceAll("{name}", "ნინო").replaceAll("{date}", weddingDate || "—").replaceAll("{venue}", venue || "—").replaceAll("{link}", "https://…");
  const key = "flex h-9 items-center justify-center rounded-lg bg-white text-[13px] text-print shadow-[0_0_0_1px_var(--color-line)]";
  return (
    <section className="card space-y-4">
      <h2 className="h2">შეტყობინების გაგზავნა</h2>
      {webhookNeeded && <form action={whAction} className="note flex flex-wrap items-center justify-between gap-3 text-ink">ბოტი ჯერ არ არის ჩართული და სტუმრებს ვერ პასუხობს<button className="btn btn-sm" disabled={whPending}>{whPending ? "ირთვება…" : "ბოტის ჩართვა"}</button></form>}
      {wh?.ok && <p role="status" className="text-sm text-good">{wh.ok}</p>}{wh?.error && <p role="alert" className="text-sm text-bad">{wh.error}</p>}
      <div className="flex flex-wrap gap-2">
        {TEMPLATES.map((t) => <button type="button" key={t.name} onClick={() => { setText(t.text); setRsvp(t.rsvp); }} className={`btn-ghost btn-sm ${text === t.text ? "border-print text-print" : ""}`}>{t.name}</button>)}
      </div>
      <form action={action} className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
        <div className="space-y-4">
          <div><textarea name="text" rows={9} aria-label="ტექსტი" className="input" value={text} onChange={(e) => setText(e.target.value)} />
            <p className="mt-2 text-[13px] leading-5 text-faint">{["{name}", "{date}", "{venue}", "{link}"].map((v) => <code key={v} className="mr-1 rounded bg-raised px-1.5 py-0.5 text-ink">{v}</code>)} თითო სტუმარს თავისი მნიშვნელობით ჩაესმება</p></div>
          <select name="audience" aria-label="ვის ეგზავნება" className="input">
            {Object.entries(audiences).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            {groups.map((g) => <option key={g} value={`group:${g}`}>ჯგუფი: {g}</option>)}
          </select>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            <label className="check"><input type="checkbox" name="with_rsvp" checked={rsvp} onChange={(e) => setRsvp(e.target.checked)} />პასუხის ღილაკები</label>
            <label className="check"><input type="checkbox" name="with_link" checked={link} onChange={(e) => setLink(e.target.checked)} />მოსაწვევის ღილაკი</label>
          </div>
        </div>
        <div className="flex flex-col rounded-xl bg-raised p-4 text-sm">
          <p className="mb-3 text-[13px] text-faint">წინასწარი ნახვა</p>
          <p className="whitespace-pre-wrap break-words rounded-xl rounded-bl bg-white p-3 leading-6 shadow-[0_0_0_1px_var(--color-line)]">{preview}</p>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5">{rsvp && <><span className={key}>მოვალ</span><span className={key}>ვერ მოვალ</span><span className={`${key} ${link ? "" : "col-span-2"}`}>ჯერ ვერ ვიცი</span></>}{link && <span className={`${key} ${rsvp ? "" : "col-span-2"}`}>მოსაწვევი</span>}</div>
        </div>
        <div className="space-y-3 md:col-span-2">
          {state?.ok && <p role="status" className="text-sm text-good">{state.ok}</p>}{state?.error && <p role="alert" className="text-sm text-bad">{state.error}</p>}
          <button className="btn w-full" disabled={pending || linked === 0}>{pending ? "იგზავნება…" : <><Send size={16} strokeWidth={1.5} />გაგზავნა</>}</button>
          {linked === 0 && <p className="text-center text-[13px] text-faint">ჯერ არცერთი სტუმარი არ არის მიბმული</p>}
        </div>
      </form>
    </section>
  );
}
