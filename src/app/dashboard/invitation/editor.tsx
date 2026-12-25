"use client";
import { useActionState, useState, useTransition } from "react";
import { Check, ChevronDown, Copy, Download, Plus, X } from "lucide-react";
import DayIcon, { DAY_ICONS, dayIconKey } from "@/components/DayIcon";
import { Paper } from "@/components/Print";
import { addGalleryPhotos, deleteGalleryPhoto, saveInvitation } from "@/lib/actions/invitation";
import { mediaUrl, upload as uploadFile } from "@/lib/media";
import { wedding } from "@/lib/session";
import { DESIGNS, type Content, type Theme, type StoryItem, type TimelineItem } from "@/lib/content";

type W = { partner1: string; partner2: string; date: string | null; time: string | null; venue: string | null; city: string | null; map_url: string | null; rsvp_deadline: string | null; published: boolean; password: string | null };

function Section({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="card group p-0">
      <summary className="flex h-14 list-none items-center justify-between px-5 [&::-webkit-details-marker]:hidden"><span className="h2">{title}</span><ChevronDown size={18} strokeWidth={1.5} className="text-faint transition-transform group-open:rotate-180" /></summary>
      <div className="space-y-4 px-5 pb-5 pt-1">{children}</div>
    </details>
  );
}
const Remove = ({ onClick, label }: { onClick: () => void; label: string }) => <button type="button" title="წაშლა" aria-label={label} onClick={onClick} className="icon-btn my-1 hover:text-bad"><X size={16} strokeWidth={1.5} /></button>;
const entry = "rounded-xl border border-line bg-page p-3";

export default function Editor({ w, content: c0, theme: t0, gallery, url, qr }: { w: W; content: Content; theme: Theme; gallery: { id: number; file: string }[]; url: string; qr: string }) {
  const [state, action, pending] = useActionState(saveInvitation, undefined);
  const [c, setC] = useState<Content>(c0);
  const [t, setT] = useState<Theme>(t0);
  const [uploading, setUploading] = useState(false);
  const [failed, setFailed] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [, start] = useTransition();
  const dc = (k: keyof Content["dresscode"], v: string) => setC({ ...c, dresscode: { ...c.dresscode, [k]: v } });
  const setStory = (i: number, p: Partial<StoryItem>) => setC({ ...c, story: c.story.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  const setTL = (i: number, p: Partial<TimelineItem>) => setC({ ...c, timeline: c.timeline.map((s, j) => (j === i ? { ...s, ...p } : s)) });

  async function upload(files: FileList | null, kind: "gallery" | "music") {
    if (!files?.length) return;
    setUploading(true); setFailed([]);
    try {
      if (kind === "gallery") setFailed(await addGalleryPhotos(Array.from(files)));
      else {
        const { path } = await uploadFile("gallery", wedding().slug, files[0], ["audio"]);
        setC((x) => ({ ...x, music_url: mediaUrl("gallery", path) }));
      }
    } catch (e) { setFailed([(e as Error).message]); }
    setUploading(false);
  }

  const failures = <>{uploading && <p className="text-[13px] text-faint">იტვირთება…</p>}{failed.map((x) => <p key={x} className="text-[13px] text-bad">{x}</p>)}</>;
  return (
    <form action={action} className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <input type="hidden" name="content" value={JSON.stringify(c)} />
      <input type="hidden" name="theme" value={JSON.stringify(t)} />
      <div className="min-w-0 space-y-3">
        <Section title="ძირითადი ინფორმაცია" open>
          <div className="grid grid-cols-2 gap-x-3 gap-y-4">
            <div><label className="label" htmlFor="partner1">სახელი 1</label><input id="partner1" name="partner1" defaultValue={w.partner1} className="input" required /></div>
            <div><label className="label" htmlFor="partner2">სახელი 2</label><input id="partner2" name="partner2" defaultValue={w.partner2} className="input" required /></div>
            <div><label className="label" htmlFor="date">თარიღი</label><input id="date" name="date" type="date" defaultValue={w.date || ""} className="input" /></div>
            <div><label className="label" htmlFor="time">დრო</label><input id="time" name="time" type="time" defaultValue={w.time || ""} className="input" /></div>
            <div><label className="label" htmlFor="venue">ლოკაცია</label><input id="venue" name="venue" defaultValue={w.venue || ""} className="input" /></div>
            <div><label className="label" htmlFor="city">ქალაქი</label><input id="city" name="city" defaultValue={w.city || ""} className="input" /></div>
            <div className="col-span-2"><label className="label" htmlFor="map_url">Google Maps ბმული</label><input id="map_url" name="map_url" defaultValue={w.map_url || ""} className="input" placeholder="https://maps.app.goo.gl/…" /></div>
            <div className="col-span-2 sm:col-span-1"><label className="label" htmlFor="rsvp_deadline">პასუხის ბოლო ვადა</label><input id="rsvp_deadline" name="rsvp_deadline" type="date" defaultValue={w.rsvp_deadline || ""} className="input" /></div>
          </div>
          <div><label className="label" htmlFor="intro">მისასალმებელი ტექსტი</label><textarea id="intro" rows={2} className="input" value={c.intro} onChange={(e) => setC({ ...c, intro: e.target.value })} /></div>
          <div><label className="label" htmlFor="closing">დასასრული (ხელმოწერა)</label><input id="closing" className="input" value={c.closing} onChange={(e) => setC({ ...c, closing: e.target.value })} /></div>
        </Section>

        <Section title="დიზაინი">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {Object.entries(DESIGNS).map(([k, d]) => (
              <button type="button" key={k} aria-pressed={t.design === k} onClick={() => setT({ ...t, design: k as Theme["design"], accent: d.ink })}
                className={`rounded-xl border p-1.5 text-sm transition-colors ${t.design === k ? "border-print shadow-[inset_0_0_0_1px_var(--print)]" : "border-line hover:border-edge"}`}>
                <Paper ink={d.ink} width={16} className="grid h-32 place-items-center rounded-md font-serif text-xl" style={{ background: d.bg, color: d.ink }}><span>{w.partner1[0]} & {w.partner2[0]}</span></Paper>
                <span className="flex h-8 items-center justify-center">{d.name}</span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div><label className="label" htmlFor="font">სახელების შრიფტი</label><select id="font" className="input" value={t.font} onChange={(e) => setT({ ...t, font: e.target.value as Theme["font"] })}><option value="serif">კლასიკური</option><option value="sans">თანამედროვე</option></select></div>
            <div><label className="label" htmlFor="entry">შესვლის ეფექტი</label><select id="entry" className="input" value={t.entry} onChange={(e) => setT({ ...t, entry: e.target.value as Theme["entry"] })}><option value="envelope">კონვერტი</option><option value="gates">ჭიშკარი</option><option value="none">გარეშე</option></select></div>
            <div><label className="label" htmlFor="accent">ნაბეჭდის ფერი</label><input id="accent" type="color" className="input p-1" value={t.accent} onChange={(e) => setT({ ...t, accent: e.target.value })} /></div>
          </div>
        </Section>

        <Section title="დღის განრიგი">
          {c.timeline.map((x, i) => (
            <div key={i} className={`${entry} grid grid-cols-[minmax(0,1fr)_112px_32px] gap-2`}>
              <input className="input" placeholder="სახელი" aria-label="სახელი" value={x.title} onChange={(e) => setTL(i, { title: e.target.value })} />
              <input className="input" type="time" aria-label="დრო" value={x.time} onChange={(e) => setTL(i, { time: e.target.value })} />
              <Remove label={`${x.title}: წაშლა`} onClick={() => setC({ ...c, timeline: c.timeline.filter((_, j) => j !== i) })} />
              <div className="col-span-3 grid gap-2 sm:grid-cols-[180px_minmax(0,1fr)]">
                <div className="relative"><DayIcon value={x.icon} size={16} className="pointer-events-none absolute left-3 top-3 text-faint" /><select className="input pl-9" aria-label="ნიშანი" value={dayIconKey(x.icon)} onChange={(e) => setTL(i, { icon: e.target.value })}>{Object.entries(DAY_ICONS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></div>
                <input className="input" placeholder="ადგილი" aria-label="ადგილი" value={x.place} onChange={(e) => setTL(i, { place: e.target.value })} />
              </div>
              <input className="input col-span-3" placeholder="აღწერა" aria-label="აღწერა" value={x.desc} onChange={(e) => setTL(i, { desc: e.target.value })} />
            </div>
          ))}
          <button type="button" className="btn-ghost btn-sm" onClick={() => setC({ ...c, timeline: [...c.timeline, { icon: "toast", title: "", time: "", place: "", desc: "" }] })}><Plus size={16} strokeWidth={1.5} />ღონისძიება</button>
        </Section>

        <Section title="ჩვენი ისტორია">
          {c.story.map((x, i) => (
            <div key={i} className={`${entry} grid grid-cols-[minmax(0,1fr)_128px_32px] gap-2`}>
              <input className="input" placeholder="სათაური" aria-label="სათაური" value={x.title} onChange={(e) => setStory(i, { title: e.target.value })} />
              <input className="input" placeholder="წელი/თარიღი" aria-label="წელი ან თარიღი" value={x.date || ""} onChange={(e) => setStory(i, { date: e.target.value })} />
              <Remove label={`${x.title}: წაშლა`} onClick={() => setC({ ...c, story: c.story.filter((_, j) => j !== i) })} />
              <textarea className="input col-span-3" rows={2} placeholder="ტექსტი" aria-label="ტექსტი" value={x.text} onChange={(e) => setStory(i, { text: e.target.value })} />
            </div>
          ))}
          <button type="button" className="btn-ghost btn-sm" onClick={() => setC({ ...c, story: [...c.story, { title: "", text: "" }] })}><Plus size={16} strokeWidth={1.5} />მომენტი</button>
        </Section>

        <Section title="დრესკოდი">
          <div className="grid grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-2">
            <div><label className="label" htmlFor="dc1">სტილი</label><input id="dc1" className="input" placeholder="კოქტეილი" value={c.dresscode.style} onChange={(e) => dc("style", e.target.value)} /></div>
            <div><label className="label" htmlFor="dc2">სასურველი ფერები (მძიმით)</label><input id="dc2" className="input" placeholder="კრემისფერი, მუქი ლურჯი" value={c.dresscode.colors} onChange={(e) => dc("colors", e.target.value)} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="dc3">აღწერა</label><textarea id="dc3" rows={2} className="input" value={c.dresscode.text} onChange={(e) => dc("text", e.target.value)} /></div>
            <div><label className="label" htmlFor="dc4">ქალბატონებისთვის</label><input id="dc4" className="input" value={c.dresscode.women} onChange={(e) => dc("women", e.target.value)} /></div>
            <div><label className="label" htmlFor="dc5">მამაკაცებისთვის</label><input id="dc5" className="input" value={c.dresscode.men} onChange={(e) => dc("men", e.target.value)} /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="dc6">გთხოვთ მოერიდოთ (მძიმით)</label><input id="dc6" className="input" placeholder="თეთრი" value={c.dresscode.avoid} onChange={(e) => dc("avoid", e.target.value)} /></div>
          </div>
        </Section>

        <Section title={`ფოტო გალერეა (${gallery.length})`}>
          {gallery.length > 0 && <div className="grid grid-cols-3 gap-2 md:grid-cols-5">
            {gallery.map((p) => (
              <div key={p.id} className="relative"><img src={mediaUrl("gallery", p.file)} alt="" className="aspect-square w-full rounded-lg object-cover" />
                <button type="button" title="წაშლა" aria-label="ფოტოს წაშლა" onClick={() => start(() => deleteGalleryPhoto(p.id))} className="icon-btn absolute right-1 top-1 bg-surface/95 hover:bg-white hover:text-bad"><X size={16} strokeWidth={1.5} /></button></div>
            ))}
          </div>}
          <input type="file" accept="image/*" multiple aria-label="ფოტოების ატვირთვა" className="input" onChange={(e) => upload(e.target.files, "gallery")} disabled={uploading} />
          {failures}
        </Section>

        <Section title="მუსიკა">
          <p className="text-[13px] leading-5 text-soft">ჩაირთვება კონვერტის გახსნისას. ატვირთეთ mp3 ან ჩასვით პირდაპირი ბმული აუდიო ფაილზე და შემდეგ დააჭირეთ „შენახვას“.</p>
          <input className="input" placeholder="https://…/song.mp3" aria-label="მუსიკის ბმული" value={c.music_url} onChange={(e) => setC({ ...c, music_url: e.target.value })} />
          <input type="file" accept="audio/mpeg,audio/mp4" aria-label="მუსიკის ატვირთვა" className="input" onChange={(e) => upload(e.target.files, "music")} disabled={uploading} />
          {failures}
          {c.music_url && <audio controls src={c.music_url} className="w-full" />}
        </Section>
      </div>

      <div className="space-y-4 lg:sticky lg:top-8">
        <section className="card space-y-4">
          <label className="check font-medium"><input type="checkbox" name="published" defaultChecked={w.published} />გამოქვეყნებული</label>
          <label className="check items-start leading-5"><input type="checkbox" className="mt-0.5" checked={c.show_table} onChange={(e) => setC({ ...c, show_table: e.target.checked })} />მაგიდის ნომერი პერსონალურ მოსაწვევზე</label>
          <div><label className="label" htmlFor="pw">პაროლი (არასავალდებულო)</label><input id="pw" name="password" defaultValue={w.password || ""} className="input" placeholder="ზოგადი ბმულისთვის" /></div>
          {state?.ok && <p role="status" className="flex items-center gap-2 text-sm text-good"><Check size={16} strokeWidth={1.5} />{state.ok}</p>}{state?.error && <p role="alert" className="text-sm text-bad">{state.error}</p>}
          <button className="btn w-full" disabled={pending || uploading}>{pending ? "ინახება…" : "შენახვა"}</button>
        </section>
        <section className="card">
          <h2 className="h2">ზოგადი ბმული</h2>
          <div className="mt-3 flex gap-2"><input readOnly aria-label="ზოგადი ბმული" value={url} className="input text-[13px]" /><button type="button" className="btn-ghost w-10 px-0" title="კოპირება" aria-label="ბმულის კოპირება" onClick={async () => { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? <Check size={16} strokeWidth={1.5} /> : <Copy size={16} strokeWidth={1.5} />}</button></div>
          <Paper width={20} className="light mx-auto mt-4 w-48 rounded-lg bg-white p-1"><img src={qr} alt="მოსაწვევის QR კოდი" className="w-full" /></Paper>
          <a href={qr} download="invitation-qr.png" className="btn-ghost btn-sm mt-3 w-full"><Download size={16} strokeWidth={1.5} />QR-ის ჩამოტვირთვა</a>
          <p className="mt-3 text-[13px] leading-5 text-faint">პერსონალური ბმულები სტუმრის სახელით და მაგიდით სტუმრების გვერდზეა.</p>
        </section>
      </div>
    </form>
  );
}
