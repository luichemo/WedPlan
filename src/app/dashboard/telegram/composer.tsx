"use client";
import { useActionState, useState } from "react";
import { sendBroadcast, setupWebhook, type SendState } from "@/lib/actions/telegram";

const TEMPLATES = [
  { name: "მოსაწვევი", rsvp: true, text: "ძვირფასო {name}, სიხარულით გეპატიჟებით ჩვენს ქორწილში! 💍\n📅 {date}\n📍 {venue}\n\nგთხოვთ, დაადასტუროთ დასწრება ქვემოთ ღილაკით." },
  { name: "RSVP შეხსენება", rsvp: true, text: "{name}, შეგახსენებთ — ჯერ არ დაგვიდასტურებია, შეძლებთ თუ არა მოსვლას. გთხოვთ, უპასუხოთ ღილაკით 🙏" },
  { name: "დღით ადრე", rsvp: false, text: "{name}, ხვალ ჩვენი დღეა! 🥂\n📍 {venue}\nდეტალები და მარშრუტი მოსაწვევშია. გელოდებით!" },
  { name: "მადლობა", rsvp: false, text: "{name}, დიდი მადლობა, რომ ჩვენთან ერთად იყავით ❤️ ფოტოებს მალე გაგიზიარებთ!" },
];

export default function Composer({ audiences, groups, linked, weddingDate, venue, webhookNeeded }: { audiences: Record<string, string>; groups: string[]; linked: number; weddingDate: string; venue: string; webhookNeeded: boolean }) {
  const [state, action, pending] = useActionState(sendBroadcast, undefined);
  const [wh, whAction, whPending] = useActionState<SendState>(setupWebhook, undefined);
  const [text, setText] = useState(TEMPLATES[0].text);
  const [rsvp, setRsvp] = useState(true);
  const preview = text.replaceAll("{name}", "ნინო").replaceAll("{date}", weddingDate || "—").replaceAll("{venue}", venue || "—").replaceAll("{link}", "https://…");
  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">შეტყობინების გაგზავნა</h2>
      </div>
      {webhookNeeded && <form action={whAction} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">ბოტი ჯერ არ არის ჩართული და სტუმრებს ვერ პასუხობს.<button className="btn btn-sm" disabled={whPending}>{whPending ? "ირთვება…" : "ბოტის ჩართვა"}</button></form>}
      {wh?.ok && <p className="text-xs text-emerald-700">{wh.ok}</p>}{wh?.error && <p className="text-xs text-red-600">{wh.error}</p>}
      <div className="flex flex-wrap gap-1">
        {TEMPLATES.map((t) => <button type="button" key={t.name} onClick={() => { setText(t.text); setRsvp(t.rsvp); }} className="btn-ghost btn-sm">{t.name}</button>)}
      </div>
      <form action={action} className="space-y-3">
        <textarea name="text" rows={6} className="input" value={text} onChange={(e) => setText(e.target.value)} />
        <p className="text-xs text-stone-500">ცვლადები: <code>{"{name}"}</code> <code>{"{date}"}</code> <code>{"{venue}"}</code> <code>{"{link}"}</code> — თითო სტუმარს თავისი მნიშვნელობით ჩაესმება.</p>
        <div className="grid grid-cols-2 gap-2">
          <select name="audience" className="input">
            {Object.entries(audiences).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            {groups.map((g) => <option key={g} value={`group:${g}`}>ჯგუფი: {g}</option>)}
          </select>
          <div className="space-y-1 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" name="with_rsvp" checked={rsvp} onChange={(e) => setRsvp(e.target.checked)} /> RSVP ღილაკები</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="with_link" defaultChecked /> მოსაწვევის ღილაკი</label>
          </div>
        </div>
        <div className="rounded-xl bg-sky-50 p-3 text-sm"><p className="mb-1 text-xs text-sky-700">წინასწარი ნახვა</p><p className="whitespace-pre-wrap">{preview}</p></div>
        {state?.ok && <p className="text-sm text-emerald-700">{state.ok}</p>}{state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button className="btn w-full" disabled={pending || linked === 0}>{pending ? "იგზავნება…" : `✈️ გაგზავნა`}</button>
        {linked === 0 && <p className="text-center text-xs text-stone-500">ჯერ არცერთი სტუმარი არ არის მიბმული</p>}
      </form>
    </div>
  );
}
