"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { submitRsvp, submitWish } from "@/lib/actions/public";
import type { Content, Theme } from "@/lib/content";

export type Props = {
  w: { slug: string; partner1: string; partner2: string; date: string | null; time: string | null; venue: string | null; city: string | null; map_url: string | null; rsvp_deadline: string | null; closed: boolean; photos: boolean };
  content: Content; theme: Theme; design: { bg: string; fg: string; card: string; muted: string };
  guest: { token: string; name: string; family: boolean; plus_ones: number; rsvp: string; rsvp_count: number | null; locked: boolean; table: string | null } | null;
  telegram: string | null; gallery: string[]; wishes: { name: string; message: string }[]; preview: boolean;
};
const MONTHS = ["იანვარი","თებერვალი","მარტი","აპრილი","მაისი","ივნისი","ივლისი","აგვისტო","სექტემბერი","ოქტომბერი","ნოემბერი","დეკემბერი"];
const COLORS: Record<string, string> = { "თეთრი": "#ffffff", "შავი": "#111111", "კრემისფერი": "#f3e9d2", "მოცისფრო": "#a9cbe6", "ცისფერი": "#a9cbe6", "მუქი ლურჯი": "#1f2f55", "ლურჯი": "#2f5fa7", "ნაცრისფერი": "#9a9a9a", "ბეჟი": "#d8c3a5", "მწვანე": "#5f8a5a", "ზეთისხილისფერი": "#7a7d4a", "ვარდისფერი": "#f1b6c3", "წითელი": "#c0392b", "ოქროსფერი": "#c9a24a", "ვერცხლისფერი": "#c0c0c0", "იასამნისფერი": "#b7a3d6", "ყავისფერი": "#7b5a43", "ბორდო": "#6d1a2a" };
const list = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean);

function Countdown({ date, time }: { date: string; time: string | null }) {
  const target = new Date(`${date}T${time || "12:00"}:00`).getTime();
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  if (now === null) return null;
  const d = Math.max(0, target - now);
  const parts = [[Math.floor(d / 864e5), "დღე"], [Math.floor(d / 36e5) % 24, "საათი"], [Math.floor(d / 6e4) % 60, "წუთი"], [Math.floor(d / 1e3) % 60, "წამი"]] as const;
  return <div className="mt-8 flex justify-center gap-3">{parts.map(([v, l]) => <div key={l} className="w-16 rounded-xl py-2" style={{ background: "var(--card)" }}><div className="text-2xl font-semibold">{v}</div><div className="text-[10px] opacity-70">{l}</div></div>)}</div>;
}

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-6 text-center text-3xl" style={{ fontFamily: "var(--head)", color: "var(--accent)" }}>{children}</h2>;
}

export default function Invitation({ w, content: c, theme, design, guest, telegram, gallery, wishes, preview }: Props) {
  const [open, setOpen] = useState(theme.entry === "none");
  const [anim, setAnim] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const [rs, rsvpAction, rp] = useActionState(submitRsvp, undefined);
  const [ws, wishAction, wp] = useActionState(submitWish, undefined);
  const [status, setStatus] = useState<string>("");
  const [lightbox, setLightbox] = useState<string | null>(null);
  const d = w.date ? new Date(w.date + "T00:00:00") : null;
  const dateStr = d ? `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : "";
  const maxCount = guest ? 1 + guest.plus_ones : 10;
  const answered = guest && guest.locked;

  const enter = () => {
    setAnim(true);
    if (c.music_url && audio.current) audio.current.play().then(() => setPlaying(true)).catch(() => {});
    setTimeout(() => { setOpen(true); window.scrollTo(0, 0); }, theme.entry === "gates" ? 1600 : 1100);
  };
  const toggleMusic = () => { if (!audio.current) return; if (playing) audio.current.pause(); else audio.current.play(); setPlaying(!playing); };
  const vars = { "--bg": design.bg, "--fg": design.fg, "--card": design.card, "--muted": design.muted, "--accent": theme.accent, "--head": theme.font === "serif" ? "var(--font-serif)" : "var(--font-sans)" } as React.CSSProperties;
  const mapsUrl = w.map_url || (w.venue ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${w.venue} ${w.city || ""}`)}` : "");
  const dirUrl = w.venue ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${w.venue} ${w.city || ""}`)}` : "";

  return (
    <div style={{ ...vars, background: "var(--bg)", color: "var(--fg)" }} className="min-h-screen">
      <style>{`
        .flap{transform-origin:top;transition:transform .6s ease,z-index 0s .3s}.env-open .flap{transform:rotateX(180deg);z-index:5}.seal{transition:opacity .3s}.env-open .seal{opacity:0}
        .letter{transition:transform .8s ease .45s}.env-open .letter{transform:translateY(-60%)}
        .gate{transition:transform 1.4s cubic-bezier(.6,.05,.3,1)}.gates-open .gate-l{transform:perspective(900px) rotateY(80deg)}.gates-open .gate-r{transform:perspective(900px) rotateY(-80deg)}
        .fade{animation:fade .9s ease both}@keyframes fade{from{opacity:0;transform:translateY(12px)}to{opacity:1}}
      `}</style>
      {c.music_url && <audio ref={audio} src={c.music_url} loop preload="none" />}
      {preview && <div className="fixed left-0 right-0 top-0 z-50 bg-amber-200 py-1 text-center text-xs text-amber-900">წინასწარი ნახვა — მოსაწვევი ჯერ არ არის გამოქვეყნებული</div>}

      {!open && (
        <div className="fixed inset-0 z-40 grid place-items-center p-6" style={{ background: "var(--bg)" }}>
          {theme.entry === "gates" ? (
            <button onClick={enter} className={`flex h-[70vh] max-h-[560px] w-full max-w-md ${anim ? "gates-open" : ""}`} aria-label="გახსნა">
              {["gate-l origin-left", "gate-r origin-right"].map((cls) => (
                <div key={cls} className={`gate ${cls} flex h-full w-1/2 items-center justify-center border-2`} style={{ borderColor: "var(--accent)", background: "repeating-linear-gradient(90deg,transparent 0 14px,color-mix(in srgb,var(--accent) 35%,transparent) 14px 16px)" }}>
                  <span className="rounded-full border px-2 py-6 text-xs" style={{ borderColor: "var(--accent)", background: "var(--bg)" }}>❦</span>
                </div>
              ))}
            </button>
          ) : (
            <button onClick={enter} className={`relative w-full max-w-md ${anim ? "env-open" : ""}`} style={{ perspective: 1000 }} aria-label="კონვერტის გახსნა">
              <div className="relative aspect-[3/2] rounded-md shadow-2xl" style={{ background: "color-mix(in srgb,var(--accent) 80%,#000)" }}>
                <div className="letter absolute inset-x-5 top-4 z-10 flex h-[88%] flex-col items-center justify-start rounded-sm pt-5 text-center shadow" style={{ background: "var(--card)", color: "var(--fg)" }}>
                  <p className="text-[10px] uppercase tracking-[0.3em] opacity-60">გეპატიჟებით</p>
                  <p className="mt-1 text-lg" style={{ fontFamily: "var(--head)" }}>{w.partner1} & {w.partner2}</p>
                </div>
                <div className="absolute inset-0 z-20 flex items-end justify-center rounded-md pb-4 text-white" style={{ background: "var(--accent)", clipPath: "polygon(0 0,50% 58%,100% 0,100% 100%,0 100%)" }}>
                  <div className="text-center">
                    {guest ? (<><p className="text-[11px] opacity-80">ძვირფასო</p><p className="text-xl" style={{ fontFamily: "var(--head)" }}>{guest.name}{guest.family ? " ოჯახით" : ""}</p>
                      {guest.table && <p className="mt-1 text-[11px] opacity-80">მაგიდა: {guest.table}</p>}</>)
                      : <p className="text-xl" style={{ fontFamily: "var(--head)" }}>{w.partner1} & {w.partner2}</p>}
                  </div>
                </div>
                <div className="flap absolute inset-x-0 top-0 z-30 h-[58%]" style={{ background: "color-mix(in srgb,var(--accent) 88%,#fff)", clipPath: "polygon(0 0,100% 0,50% 100%)" }} />
                <div className="seal absolute left-1/2 top-[58%] z-40 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-sm text-white shadow-lg" style={{ background: "color-mix(in srgb,var(--accent) 55%,#000)" }}>{w.partner1[0]}{w.partner2[0]}</div>
              </div>
              <p className="mt-8 text-sm opacity-70">დააჭირეთ გასახსნელად</p>
            </button>
          )}
        </div>
      )}

      {open && (
        <main className="fade mx-auto max-w-3xl px-5 pb-24">
          {c.music_url && <button onClick={toggleMusic} className="fixed bottom-4 right-4 z-30 grid h-11 w-11 place-items-center rounded-full shadow-lg" style={{ background: "var(--card)" }} aria-label="მუსიკა">{playing ? "🔊" : "🔈"}</button>}
          <section className="flex min-h-[90vh] flex-col items-center justify-center text-center">
            {guest && <p className="mb-6 text-sm" style={{ color: "var(--muted)" }}>ძვირფასო {guest.name}{guest.family ? " ოჯახით" : ""}</p>}
            <p className="text-sm uppercase tracking-[0.3em]" style={{ color: "var(--muted)" }}>გეპატიჟებით</p>
            <h1 className="my-6 text-5xl leading-tight md:text-7xl" style={{ fontFamily: "var(--head)" }}>{w.partner1}<span className="block text-3xl" style={{ color: "var(--accent)" }}>&</span>{w.partner2}</h1>
            <p className="max-w-md" style={{ color: "var(--muted)" }}>{c.intro}</p>
            {dateStr && <p className="mt-6 text-xl">{dateStr}{w.time ? ` · ${w.time}` : ""}</p>}
            {w.venue && <p style={{ color: "var(--muted)" }}>{w.venue}{w.city ? `, ${w.city}` : ""}</p>}
            {guest?.table && <p className="mt-4 rounded-full px-4 py-1 text-sm" style={{ background: "var(--card)" }}>თქვენი მაგიდა: <b>{guest.table}</b></p>}
            {w.date && <Countdown date={w.date} time={w.time} />}
          </section>

          {c.story.length > 0 && (
            <section className="py-14"><H2>ჩვენი ისტორია</H2>
              <ol className="relative space-y-8 border-l pl-6" style={{ borderColor: "var(--accent)" }}>
                {c.story.map((s, i) => <li key={i}><span className="absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full" style={{ background: "var(--accent)" }} />
                  {s.date && <p className="text-xs" style={{ color: "var(--muted)" }}>{s.date}</p>}<h3 className="text-lg font-semibold">{s.title}</h3><p style={{ color: "var(--muted)" }}>{s.text}</p></li>)}
              </ol>
            </section>
          )}

          {c.timeline.length > 0 && (
            <section className="py-14"><H2>დღის განრიგი</H2>
              <div className="space-y-3">{c.timeline.map((t, i) => (
                <div key={i} className="flex gap-4 rounded-2xl p-4" style={{ background: "var(--card)" }}>
                  <div className="text-3xl">{t.icon}</div>
                  <div className="flex-1"><div className="flex flex-wrap justify-between gap-2"><h3 className="font-semibold">{t.title}</h3><span style={{ color: "var(--accent)" }}>{t.time}</span></div>
                    {t.place && <p className="text-sm">📍 {t.place}</p>}{t.desc && <p className="text-sm" style={{ color: "var(--muted)" }}>{t.desc}</p>}</div>
                </div>))}</div>
            </section>
          )}

          {w.venue && (
            <section className="py-14 text-center"><H2>ლოკაცია</H2>
              <p className="text-xl">{w.venue}</p><p style={{ color: "var(--muted)" }}>{w.city}</p>
              <div className="mt-5 flex justify-center gap-3">
                <a href={mapsUrl} target="_blank" className="rounded-full px-5 py-2 text-sm text-white" style={{ background: "var(--accent)" }}>რუკაზე ნახვა</a>
                <a href={dirUrl} target="_blank" className="rounded-full border px-5 py-2 text-sm" style={{ borderColor: "var(--accent)" }}>მარშრუტი</a>
              </div>
            </section>
          )}

          {(c.dresscode.style || c.dresscode.text || c.dresscode.colors) && (
            <section className="py-14 text-center"><H2>დრესკოდი</H2>
              {c.dresscode.style && <p className="text-xl">{c.dresscode.style}</p>}
              {c.dresscode.text && <p className="mx-auto mt-2 max-w-lg" style={{ color: "var(--muted)" }}>{c.dresscode.text}</p>}
              {list(c.dresscode.colors).length > 0 && <div className="mt-5 flex flex-wrap justify-center gap-4">{list(c.dresscode.colors).map((x) => <div key={x} className="text-xs"><div className="mx-auto mb-1 h-10 w-10 rounded-full border" style={{ background: COLORS[x] || "#ddd" }} />{x}</div>)}</div>}
              {list(c.dresscode.avoid).length > 0 && <p className="mt-4 text-sm" style={{ color: "var(--muted)" }}>გთხოვთ, მოერიდოთ: {list(c.dresscode.avoid).join(", ")}</p>}
              <div className="mt-5 grid gap-3 text-left text-sm md:grid-cols-2">
                {c.dresscode.women && <div className="rounded-2xl p-4" style={{ background: "var(--card)" }}><b>ქალბატონებისთვის</b><p style={{ color: "var(--muted)" }}>{c.dresscode.women}</p></div>}
                {c.dresscode.men && <div className="rounded-2xl p-4" style={{ background: "var(--card)" }}><b>მამაკაცებისთვის</b><p style={{ color: "var(--muted)" }}>{c.dresscode.men}</p></div>}
              </div>
            </section>
          )}

          {gallery.length > 0 && (
            <section className="py-14"><H2>გალერეა</H2>
              <div className="columns-2 gap-2 md:columns-3">{gallery.map((g) => <img key={g} src={g} alt="" onClick={() => setLightbox(g)} className="mb-2 w-full cursor-zoom-in rounded-lg" loading="lazy" />)}</div>
            </section>
          )}

          <section id="rsvp" className="py-14"><H2>დასწრების დადასტურება</H2>
            <div className="mx-auto max-w-md rounded-2xl p-6" style={{ background: "var(--card)" }}>
              {w.rsvp_deadline && <p className="mb-3 text-center text-sm" style={{ color: "var(--muted)" }}>გთხოვთ, უპასუხოთ {w.rsvp_deadline}-მდე</p>}
              {rs?.ok ? <p className="text-center text-lg">{rs.ok}</p> : answered ? (
                <p className="text-center">თქვენი პასუხი: <b>{guest!.rsvp === "yes" ? `მოვალ ✅${guest!.rsvp_count && guest!.rsvp_count > 1 ? ` (${guest!.rsvp_count})` : ""}` : "ვერ მოვალ"}</b><br /><span className="text-xs" style={{ color: "var(--muted)" }}>ცვლილებისთვის დაუკავშირდით მასპინძლებს</span></p>
              ) : w.closed ? <p className="text-center">პასუხების მიღება დასრულებულია</p> : (
                <form action={rsvpAction} className="space-y-3">
                  <input type="hidden" name="slug" value={w.slug} /><input type="hidden" name="g" value={guest?.token || ""} /><input type="hidden" name="status" value={status} />
                  {!guest && <input name="name" required placeholder="სახელი და გვარი *" className="w-full rounded-xl border bg-transparent px-3 py-2.5 outline-none" style={{ borderColor: "var(--muted)" }} />}
                  <div className="grid gap-2">
                    {[["yes", "დიახ, დავესწრები"], ["no", "სამწუხაროდ, ვერ მოვალ"], ["maybe", "ჯერ ვერ ვიცი"]].map(([v, l]) => (
                      <button type="button" key={v} onClick={() => setStatus(v)} className="rounded-xl border px-3 py-2.5 text-sm transition" style={{ borderColor: status === v ? "var(--accent)" : "var(--muted)", background: status === v ? "color-mix(in srgb,var(--accent) 15%,transparent)" : "transparent" }}>{l}</button>
                    ))}
                  </div>
                  {status === "yes" && (maxCount > 1 || !guest) && (
                    <label className="flex items-center justify-between text-sm">რამდენი იქნებით (თქვენი ჩათვლით)?
                      <select name="count" defaultValue={guest ? maxCount : 1} className="rounded-lg border bg-transparent px-2 py-1" style={{ borderColor: "var(--muted)" }}>{Array.from({ length: maxCount }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>
                  )}
                  <textarea name="note" rows={2} placeholder="შენიშვნა (არასავალდებულო)" className="w-full rounded-xl border bg-transparent px-3 py-2 text-sm outline-none" style={{ borderColor: "var(--muted)" }} />
                  {rs?.error && <p className="text-sm text-red-600">{rs.error}</p>}
                  <button disabled={!status || rp} className="w-full rounded-xl py-3 text-white disabled:opacity-40" style={{ background: "var(--accent)" }}>{rp ? "იგზავნება…" : "პასუხის გაგზავნა"}</button>
                </form>
              )}
              {telegram && <a href={telegram} target="_blank" className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#229ED9] py-2.5 text-sm text-white">✈️ სიახლეების მიღება Telegram-ში</a>}
            </div>
          </section>

          <section className="py-14"><H2>მილოცვების წიგნი</H2>
            <form action={wishAction} className="mx-auto max-w-md space-y-2 rounded-2xl p-6" style={{ background: "var(--card)" }}>
              <input type="hidden" name="slug" value={w.slug} />
              <input name="name" required defaultValue={guest?.name || ""} placeholder="სახელი" className="w-full rounded-xl border bg-transparent px-3 py-2.5 outline-none" style={{ borderColor: "var(--muted)" }} />
              <textarea name="message" required maxLength={1000} rows={3} placeholder="თქვენი მილოცვა…" className="w-full rounded-xl border bg-transparent px-3 py-2 outline-none" style={{ borderColor: "var(--muted)" }} />
              {ws?.ok && <p className="text-sm">{ws.ok}</p>}{ws?.error && <p className="text-sm text-red-600">{ws.error}</p>}
              <button disabled={wp} className="w-full rounded-xl py-2.5 text-white" style={{ background: "var(--accent)" }}>მილოცვის გაგზავნა</button>
            </form>
            {wishes.length > 0 && <div className="mt-6 grid gap-3 md:grid-cols-2">{wishes.map((x, i) => <blockquote key={i} className="rounded-2xl p-4" style={{ background: "var(--card)" }}><p>„{x.message}“</p><footer className="mt-2 text-sm" style={{ color: "var(--muted)" }}>— {x.name}</footer></blockquote>)}</div>}
          </section>

          {w.photos && <section className="py-10 text-center"><Link href={`/m/?s=${w.slug}`} className="rounded-full border px-5 py-2 text-sm" style={{ borderColor: "var(--accent)" }}>📸 გააზიარეთ ფოტოები ქორწილიდან</Link></section>}

          <footer className="pt-10 text-center">
            <p style={{ color: "var(--muted)" }}>{c.closing}</p>
            <p className="mt-1 text-2xl" style={{ fontFamily: "var(--head)" }}>{w.partner1} & {w.partner2}</p>
          </footer>
        </main>
      )}
      {lightbox && <div onClick={() => setLightbox(null)} className="fixed inset-0 z-50 grid place-items-center bg-black/85 p-4"><img src={lightbox} alt="" className="max-h-full max-w-full rounded" /></div>}
    </div>
  );
}
