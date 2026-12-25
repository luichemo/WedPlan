"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, Check, Send, Volume2, VolumeX } from "lucide-react";
import DayIcon from "@/components/DayIcon";
import { Cloth, Hem, Medallion, Paper } from "@/components/Print";
import { submitRsvp, submitWish } from "@/lib/actions/public";
import type { Content, Design, Theme } from "@/lib/content";
import { onInk } from "@/lib/print";
import { geDate } from "@/lib/util";

export type Props = {
  w: { slug: string; partner1: string; partner2: string; date: string | null; time: string | null; venue: string | null; city: string | null; map_url: string | null; rsvp_deadline: string | null; closed: boolean; photos: boolean };
  content: Content; theme: Theme; design: Design;
  guest: { token: string; name: string; family: boolean; plus_ones: number; rsvp: string; rsvp_count: number | null; locked: boolean; table: string | null } | null;
  telegram: string | null; gallery: string[]; wishes: { name: string; message: string }[]; preview: boolean;
};
const COLORS: Record<string, string> = { "თეთრი": "#ffffff", "შავი": "#111111", "კრემისფერი": "#f3e9d2", "მოცისფრო": "#a9cbe6", "ცისფერი": "#a9cbe6", "მუქი ლურჯი": "#1f2f55", "ლურჯი": "#2f5fa7", "ნაცრისფერი": "#9a9a9a", "ბეჟი": "#d8c3a5", "მწვანე": "#5f8a5a", "ზეთისხილისფერი": "#7a7d4a", "ვარდისფერი": "#f1b6c3", "წითელი": "#c0392b", "ოქროსფერი": "#c9a24a", "ვერცხლისფერი": "#c0c0c0", "იასამნისფერი": "#b7a3d6", "ყავისფერი": "#7b5a43", "ბორდო": "#6d1a2a" };
const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

/** "მაგიდა 2" says it already; a table called "მეგობრები" needs the word. */
const tableName = (t: string) => (t.includes("მაგიდა") ? t : `მაგიდა „${t}“`);

function Countdown({ date, time }: { date: string; time: string | null }) {
  const target = new Date(`${date}T${time || "12:00"}:00`).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  const d = Math.max(0, target - (now ?? target));
  const parts = [[Math.floor(d / 864e5), "დღე"], [Math.floor(d / 36e5) % 24, "საათი"], [Math.floor(d / 6e4) % 60, "წუთი"], [Math.floor(d / 1e3) % 60, "წამი"]] as const;
  return (
    <div className={`mt-10 flex justify-center transition-opacity duration-500 ${now === null ? "opacity-0" : ""}`}>{parts.map(([v, l], i) => (
      <div key={l} className="w-[68px] sm:w-20" style={{ borderLeft: i ? "1px solid var(--rule)" : 0 }}><div className="num text-2xl leading-8 sm:text-[28px]">{v}</div><div className="text-[13px]" style={{ color: "var(--muted)" }}>{l}</div></div>
    ))}</div>
  );
}

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-8 text-center text-[28px] leading-9 sm:text-[32px]" style={{ fontFamily: "var(--head)", color: "var(--accent)" }}>{children}</h2>;
}
const field = "w-full rounded-[10px] border bg-transparent px-3 text-base outline-offset-2 placeholder:text-[var(--muted)] sm:text-sm";
const box = { borderColor: "var(--rule-strong)" };

export default function Invitation({ w, content: c, theme, design, guest, telegram, gallery, wishes, preview }: Props) {
  const [open, setOpen] = useState(theme.entry === "none");
  const [anim, setAnim] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const [rs, rsvpAction, rp] = useActionState(submitRsvp, undefined);
  const [ws, wishAction, wp] = useActionState(submitWish, undefined);
  const [status, setStatus] = useState<string>("");
  const [lightbox, setLightbox] = useState<string | null>(null);
  const dateStr = geDate(w.date);
  const maxCount = guest ? 1 + guest.plus_ones : 10;
  const answered = guest && guest.locked;

  const enter = () => {
    setAnim(true);
    if (c.music_url && audio.current) audio.current.play().then(() => setPlaying(true)).catch(() => {});
    setTimeout(() => { setOpen(true); window.scrollTo(0, 0); }, theme.entry === "gates" ? 1300 : 1150);
  };
  const toggleMusic = () => { if (!audio.current) return; if (playing) audio.current.pause(); else audio.current.play(); setPlaying(!playing); };
  const accent = theme.accent, solid = onInk(accent);
  const cloth = design.cloth || accent;
  const print = design.cloth ? accent : solid === "#ffffff" ? "#f4f6fb" : solid;
  const vars = {
    "--bg": design.bg, "--fg": design.fg, "--card": design.card, "--muted": design.muted, "--accent": accent, "--solid": solid,
    "--rule": "color-mix(in srgb, var(--fg) 14%, transparent)", "--rule-strong": "color-mix(in srgb, var(--fg) 30%, transparent)",
    "--head": theme.font === "serif" ? "var(--font-serif)" : "var(--font-sans)",
  } as React.CSSProperties;
  const clothStyle = { "--cloth": cloth, color: print } as React.CSSProperties;
  const primary = { background: "var(--accent)", color: "var(--solid)" };
  const mapsUrl = w.map_url || (w.venue ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${w.venue} ${w.city || ""}`)}` : "");
  const dirUrl = w.venue ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${w.venue} ${w.city || ""}`)}` : "";

  const names = `${w.partner1} & ${w.partner2}`;
  const hint = <span className="rounded-[10px] bg-white px-4 py-2.5 text-sm text-ink shadow-[0_8px_24px_-8px_rgb(0_0_0/0.5)]">დააჭირეთ გასახსნელად</span>;

  return (
    <div style={{ ...vars, background: "var(--bg)", color: "var(--fg)" }} className="min-h-svh">
      <style>{`
        .flap{transform-origin:top;transition:transform .55s var(--ease-soft),z-index 0s .25s}.env-open .flap{transform:rotateX(180deg);z-index:5}
        .seal{transition:opacity .25s var(--ease-soft)}.env-open .seal{opacity:0}
        .letter{transition:transform .75s var(--ease-soft) .4s}.env-open .letter{transform:translateY(-46%)}
        .entry{transition:opacity .35s var(--ease-soft) .85s}.entry-open{opacity:0}
        .gate{transition:transform 1.2s cubic-bezier(.5,0,.2,1)}.gates-open .gate-l{transform:perspective(1400px) rotateY(96deg)}.gates-open .gate-r{transform:perspective(1400px) rotateY(-96deg)}
      `}</style>
      {c.music_url && <audio ref={audio} src={c.music_url} loop preload="none" />}
      {preview && <div className="fixed inset-x-0 top-0 z-50 bg-ink py-1.5 text-center text-[13px] text-white">წინასწარი ნახვა: მოსაწვევი ჯერ არ არის გამოქვეყნებული</div>}

      {!open && (theme.entry === "gates" ? (
        <button onClick={enter} className={`fixed inset-0 z-40 block w-full overflow-hidden ${anim ? "gates-open" : ""}`} style={{ background: "var(--bg)" }} aria-label="ჭიშკრის გახსნა">
          <span className="absolute inset-0 grid place-items-center text-[clamp(32px,9vw,64px)] leading-tight" style={{ fontFamily: "var(--head)", color: "var(--accent)" }}>{names}</span>
          {(["l", "r"] as const).map((x) => (
            <Cloth key={x} className={`gate gate-${x} !absolute inset-y-0 w-1/2 ${x === "l" ? "left-0 origin-left" : "right-0 origin-right"}`} style={clothStyle}>
              <Medallion className={`absolute top-1/2 w-[max(760px,120vmin)] max-w-none -translate-y-1/2 ${x === "l" ? "left-full -translate-x-1/2" : "right-full translate-x-1/2"}`} />
              <span className={`absolute inset-y-0 w-px ${x === "l" ? "right-0" : "left-0"}`} style={{ background: "rgb(0 0 0 / .35)" }} />
            </Cloth>
          ))}
          <span className={`absolute inset-x-0 bottom-[max(40px,8vh)] flex justify-center transition-opacity ${anim ? "opacity-0" : ""}`}>{hint}</span>
        </button>
      ) : (
        <button onClick={enter} className={`entry fixed inset-0 z-40 block w-full ${anim ? "env-open entry-open" : ""}`} aria-label="კონვერტის გახსნა">
          <Cloth className="grid h-full place-items-center p-6" style={clothStyle}>
            <Medallion className="absolute left-1/2 top-1/2 -z-10 w-[max(820px,120vmin)] max-w-none -translate-x-1/2 -translate-y-1/2" />
            <span className="relative block aspect-[7/5] w-full max-w-[460px] sm:aspect-[3/2] text-ink drop-shadow-[0_18px_28px_rgb(0_0_0/0.4)]" style={{ perspective: 1000 }}>
              <span className="absolute inset-0 rounded-md" style={{ background: "color-mix(in srgb, var(--cloth) 88%, #000)" }} />
              <span className="letter absolute inset-x-4 top-3 z-10 flex h-[90%] flex-col items-center rounded-sm bg-white pt-7 text-center">
                <span className="text-[13px] text-soft">გეპატიჟებით</span>
                <span className="mt-1 text-xl" style={{ fontFamily: "var(--head)", color: cloth }}>{names}</span>
              </span>
              <span className="absolute inset-0 z-20 rounded-md bg-[#fbfbfa]" style={{ clipPath: "polygon(0 0,50% 50%,100% 0,100% 100%,0 100%)" }} />
              <span className="absolute inset-0 z-20 rounded-md bg-white" style={{ clipPath: "polygon(0 100%,50% 43%,100% 100%)" }} />
              <span className="absolute inset-x-6 bottom-4 z-30 block text-center sm:bottom-6">
                {guest ? <><span className="block text-[13px] text-soft">ძვირფასო</span><span className="block text-xl leading-7 sm:text-2xl sm:leading-8" style={{ fontFamily: "var(--head)" }}>{guest.name}{guest.family ? " ოჯახით" : ""}</span>
                  {guest.table && <span className="mt-0.5 block text-[13px] text-soft">{tableName(guest.table)}</span>}</>
                  : <span className="block text-xl leading-8 sm:text-2xl" style={{ fontFamily: "var(--head)" }}>{names}</span>}
              </span>
              <span className="flap absolute inset-x-0 top-0 z-30 h-[52%]" style={{ filter: "drop-shadow(0 1px 1px rgb(0 0 0 / .22))" }}><span className="absolute inset-0 bg-[#f1f1ef]" style={{ clipPath: "polygon(0 0,100% 0,50% 100%)" }} /></span>
              <span className="seal absolute left-1/2 top-[49%] z-40 grid size-11 sm:size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-sm" style={{ background: cloth, color: print, fontFamily: "var(--head)" }}><span className="absolute inset-[3px] rounded-full border border-current opacity-70" />{w.partner1[0]}&{w.partner2[0]}</span>
            </span>
            <span className={`absolute inset-x-0 bottom-[max(40px,8vh)] flex justify-center transition-opacity ${anim ? "opacity-0" : ""}`}>{hint}</span>
          </Cloth>
        </button>
      ))}

      {open && (
        <main className="rise">
          {c.music_url && <button onClick={toggleMusic} className="fixed bottom-4 right-4 z-30 grid size-11 place-items-center rounded-full border" style={{ background: "var(--card)", borderColor: "var(--rule-strong)" }} aria-label={playing ? "მუსიკის გამორთვა" : "მუსიკის ჩართვა"}>{playing ? <Volume2 size={18} strokeWidth={1.5} /> : <VolumeX size={18} strokeWidth={1.5} />}</button>}
          <div className={`p-3 sm:p-6 ${preview ? "pt-10 sm:pt-12" : ""}`}>
            <Paper ink={accent} width={32} className="flex min-h-[calc(100svh-24px)] flex-col items-center justify-center px-2 py-12 text-center sm:min-h-[calc(100svh-48px)]">
              {guest && <p className="text-base">ძვირფასო {guest.name}{guest.family ? " ოჯახით" : ""}</p>}
              <p className="mt-1 text-base" style={{ color: "var(--muted)" }}>გეპატიჟებით</p>
              <h1 className="my-8 max-w-full break-words text-[clamp(40px,11.500vw,96px)] leading-[1.12]" style={{ fontFamily: "var(--head)", color: "var(--accent)" }}>{w.partner1}<span className="block text-[0.5em] leading-[1.4]">&</span>{w.partner2}</h1>
              <p className="max-w-md leading-7" style={{ color: "var(--muted)" }}>{c.intro}</p>
              {dateStr && <p className="num mt-8 text-xl leading-8">{dateStr}{w.time ? `, ${w.time}` : ""}</p>}
              {w.venue && <p style={{ color: "var(--muted)" }}>{w.venue}{w.city ? `, ${w.city}` : ""}</p>}
              {guest?.table && <p className="mt-5 text-base">თქვენი ადგილი: <span className="font-medium">{tableName(guest.table)}</span></p>}
              {w.date && <Countdown date={w.date} time={w.time} />}
            </Paper>
          </div>

          <div className="mx-auto max-w-2xl px-5">
            {c.story.length > 0 && (
              <section className="py-16"><H2>ჩვენი ისტორია</H2>
                <ol className="space-y-8 border-l pl-6" style={{ borderColor: "var(--rule-strong)" }}>
                  {c.story.map((s, i) => <li key={i} className="relative"><span className="absolute -left-[29px] top-2 size-[9px] rounded-full" style={{ background: "var(--accent)" }} />
                    {s.date && <p className="num text-[13px]" style={{ color: "var(--muted)" }}>{s.date}</p>}<h3 className="text-lg font-medium leading-7">{s.title}</h3><p className="mt-1 leading-7" style={{ color: "var(--muted)" }}>{s.text}</p></li>)}
                </ol>
              </section>
            )}

            {c.timeline.length > 0 && (
              <section className="py-16"><H2>დღის განრიგი</H2>
                <ul className="border-y" style={{ borderColor: "var(--rule)" }}>{c.timeline.map((t, i) => (
                  <li key={i} className="grid grid-cols-[64px_24px_minmax(0,1fr)] gap-x-3 border-t py-5 first:border-t-0 sm:grid-cols-[96px_24px_minmax(0,1fr)]" style={{ borderColor: "var(--rule)" }}>
                    <span className="num text-xl leading-7">{t.time}</span>
                    <span className="flex h-7 items-center" style={{ color: "var(--accent)" }}><DayIcon value={t.icon} /></span>
                    <div><h3 className="text-lg font-medium leading-7">{t.title}</h3>
                      {t.place && <p className="leading-6">{t.place}</p>}{t.desc && <p className="leading-6" style={{ color: "var(--muted)" }}>{t.desc}</p>}</div>
                  </li>))}</ul>
              </section>
            )}

            {w.venue && (
              <section className="py-16 text-center"><H2>ლოკაცია</H2>
                <p className="text-xl leading-8">{w.venue}</p><p style={{ color: "var(--muted)" }}>{w.city}</p>
                <div className="mt-6 flex justify-center gap-3">
                  <a href={mapsUrl} target="_blank" className="flex h-11 items-center rounded-[10px] px-5 text-sm font-medium" style={primary}>რუკაზე ნახვა</a>
                  <a href={dirUrl} target="_blank" className="flex h-11 items-center rounded-[10px] border px-5 text-sm font-medium" style={box}>მარშრუტი</a>
                </div>
              </section>
            )}

            {(c.dresscode.style || c.dresscode.text || c.dresscode.colors) && (
              <section className="py-16 text-center"><H2>დრესკოდი</H2>
                {c.dresscode.style && <p className="text-xl leading-8">{c.dresscode.style}</p>}
                {c.dresscode.text && <p className="mx-auto mt-2 max-w-lg leading-7" style={{ color: "var(--muted)" }}>{c.dresscode.text}</p>}
                {list(c.dresscode.colors).length > 0 && <ul className="mt-6 flex flex-wrap justify-center gap-5">{list(c.dresscode.colors).map((x) => <li key={x} className="text-[13px]"><span className="mx-auto mb-2 block size-12 rounded-full border" style={{ background: COLORS[x] || "#ddd", borderColor: "var(--rule)" }} />{x}</li>)}</ul>}
                {list(c.dresscode.avoid).length > 0 && <p className="mt-6 text-sm" style={{ color: "var(--muted)" }}>გთხოვთ, მოერიდოთ: {list(c.dresscode.avoid).join(", ")}</p>}
                {(c.dresscode.women || c.dresscode.men) && <dl className="mt-8 grid grid-cols-1 gap-6 border-t pt-6 text-left leading-6 sm:grid-cols-2" style={{ borderColor: "var(--rule)" }}>
                  {c.dresscode.women && <div><dt className="font-medium">ქალბატონებისთვის</dt><dd className="mt-1" style={{ color: "var(--muted)" }}>{c.dresscode.women}</dd></div>}
                  {c.dresscode.men && <div><dt className="font-medium">მამაკაცებისთვის</dt><dd className="mt-1" style={{ color: "var(--muted)" }}>{c.dresscode.men}</dd></div>}
                </dl>}
              </section>
            )}

            {gallery.length > 0 && (
              <section className="py-16"><H2>გალერეა</H2>
                <div className="columns-2 gap-2 sm:columns-3">{gallery.map((g) => <button key={g} type="button" onClick={() => setLightbox(g)} aria-label="ფოტოს გადიდება" className="mb-2 block w-full"><img src={g} alt="" className="w-full rounded-lg" loading="lazy" /></button>)}</div>
              </section>
            )}

            <section id="rsvp" className="py-16"><H2>დასწრების დადასტურება</H2>
              <div className="mx-auto max-w-md rounded-2xl border p-5 sm:p-6" style={{ background: "var(--card)", borderColor: "var(--rule)" }}>
                {w.rsvp_deadline && <p className="num mb-4 text-center text-sm" style={{ color: "var(--muted)" }}>პასუხის ბოლო ვადა: {geDate(w.rsvp_deadline)}</p>}
                {rs?.ok ? <p role="status" className="py-4 text-center text-lg">{rs.ok}</p> : answered ? (
                  <p className="text-center leading-7">თქვენი პასუხი: <b className="font-medium">{guest!.rsvp === "yes" ? `მოვალ${guest!.rsvp_count && guest!.rsvp_count > 1 ? `, ${guest!.rsvp_count} ადამიანი` : ""}` : "ვერ მოვალ"}</b><br /><span className="text-[13px]" style={{ color: "var(--muted)" }}>ცვლილებისთვის დაუკავშირდით მასპინძლებს</span></p>
                ) : w.closed ? <p className="text-center">პასუხების მიღება დასრულებულია</p> : (
                  <form action={rsvpAction} className="space-y-3">
                    <input type="hidden" name="slug" value={w.slug} /><input type="hidden" name="g" value={guest?.token || ""} /><input type="hidden" name="status" value={status} />
                    {!guest && <input name="name" required placeholder="სახელი და გვარი" aria-label="სახელი და გვარი" autoComplete="name" className={`${field} h-11`} style={box} />}
                    <div className="grid gap-2">
                      {[["yes", "დიახ, დავესწრები"], ["no", "სამწუხაროდ, ვერ მოვალ"], ["maybe", "ჯერ ვერ ვიცი"]].map(([v, l]) => (
                        <button type="button" key={v} aria-pressed={status === v} onClick={() => setStatus(v)} className="flex h-12 items-center justify-between rounded-[10px] border px-4 text-left text-base transition-colors sm:text-sm" style={status === v ? { borderColor: "var(--accent)", boxShadow: "inset 0 0 0 1px var(--accent)" } : box}>{l}{status === v && <Check size={18} strokeWidth={1.5} style={{ color: "var(--accent)" }} />}</button>
                      ))}
                    </div>
                    {status === "yes" && (maxCount > 1 || !guest) && (
                      <label className="flex items-center justify-between gap-4 text-sm leading-5">რამდენი იქნებით, თქვენი ჩათვლით?
                        <select name="count" defaultValue={guest ? maxCount : 1} className="num h-11 w-20 shrink-0 rounded-[10px] border bg-[var(--card)] px-3 text-base sm:text-sm" style={box}>{Array.from({ length: maxCount }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>
                    )}
                    <textarea name="note" rows={2} placeholder="შენიშვნა (არასავალდებულო)" aria-label="შენიშვნა" className={`${field} py-2.5 leading-6`} style={box} />
                    {rs?.error && <p role="alert" className="text-sm">{rs.error}</p>}
                    <button disabled={!status || rp} className="h-12 w-full rounded-[10px] text-base font-medium transition-opacity disabled:opacity-40" style={primary}>{rp ? "იგზავნება…" : "პასუხის გაგზავნა"}</button>
                  </form>
                )}
                {telegram && <a href={telegram} target="_blank" className="mt-3 flex h-12 items-center justify-center gap-2 rounded-[10px] border text-sm font-medium" style={box}><Send size={18} strokeWidth={1.5} style={{ color: "var(--accent)" }} />სიახლეების მიღება Telegram-ში</a>}
              </div>
            </section>

            <section className="py-16"><H2>მილოცვების წიგნი</H2>
              <form action={wishAction} className="mx-auto max-w-md space-y-3 rounded-2xl border p-5 sm:p-6" style={{ background: "var(--card)", borderColor: "var(--rule)" }}>
                <input type="hidden" name="slug" value={w.slug} />
                <input name="name" required defaultValue={guest?.name || ""} placeholder="სახელი" aria-label="სახელი" className={`${field} h-11`} style={box} />
                <textarea name="message" required maxLength={1000} rows={3} placeholder="თქვენი მილოცვა" aria-label="თქვენი მილოცვა" className={`${field} py-2.5 leading-6`} style={box} />
                {ws?.ok && <p role="status" className="text-sm">{ws.ok}</p>}{ws?.error && <p role="alert" className="text-sm">{ws.error}</p>}
                <button disabled={wp} className="h-12 w-full rounded-[10px] text-base font-medium disabled:opacity-40" style={primary}>მილოცვის გაგზავნა</button>
              </form>
              {wishes.length > 0 && <div className="mt-10 border-b" style={{ borderColor: "var(--rule)" }}>{wishes.map((x, i) => <blockquote key={i} className="grid gap-1 border-t py-5 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-6" style={{ borderColor: "var(--rule)" }}><footer className="font-medium leading-7">{x.name}</footer><p className="leading-7" style={{ color: "var(--muted)" }}>{x.message}</p></blockquote>)}</div>}
            </section>

            {w.photos && <section className="pb-16 text-center"><Link href={`/m/?s=${w.slug}`} className="inline-flex h-12 items-center gap-2 rounded-[10px] border px-5 text-sm font-medium" style={box}><Camera size={18} strokeWidth={1.5} style={{ color: "var(--accent)" }} />გააზიარეთ ფოტოები ქორწილიდან</Link></section>}
          </div>

          <footer>
            <Cloth className="pb-16 text-center" style={clothStyle}>
              <Hem />
              <p className="mt-14 opacity-85">{c.closing}</p>
              <p className="mt-2 px-5 text-[32px] leading-10" style={{ fontFamily: "var(--head)" }}>{names}</p>
            </Cloth>
          </footer>
        </main>
      )}
      {lightbox && <button type="button" onClick={() => setLightbox(null)} aria-label="დახურვა" className="fixed inset-0 z-50 grid w-full place-items-center bg-black/85 p-4"><img src={lightbox} alt="" className="max-h-[calc(100svh-32px)] max-w-full rounded" /></button>}
    </div>
  );
}
