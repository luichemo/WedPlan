"use client";
import { useActionState, useState, useTransition } from "react";
import { addGalleryPhotos, deleteGalleryPhoto, saveInvitation } from "@/lib/actions/invitation";
import { mediaUrl, upload as uploadFile } from "@/lib/media";
import { wedding } from "@/lib/session";
import { DESIGNS, type Content, type Theme, type StoryItem, type TimelineItem } from "@/lib/content";

type W = { partner1: string; partner2: string; date: string | null; time: string | null; venue: string | null; city: string | null; map_url: string | null; rsvp_deadline: string | null; published: boolean; password: string | null };

function Section({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return <details open={open} className="card group"><summary className="cursor-pointer list-none font-semibold">{title} <span className="float-right text-stone-400 group-open:rotate-180">▾</span></summary><div className="mt-4 space-y-3">{children}</div></details>;
}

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

  return (
    <form action={action} className="grid gap-4 lg:grid-cols-3">
      <input type="hidden" name="content" value={JSON.stringify(c)} />
      <input type="hidden" name="theme" value={JSON.stringify(t)} />
      <div className="space-y-4 lg:col-span-2">
        <Section title="ძირითადი ინფორმაცია" open>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">სახელი 1</label><input name="partner1" defaultValue={w.partner1} className="input" required /></div>
            <div><label className="label">სახელი 2</label><input name="partner2" defaultValue={w.partner2} className="input" required /></div>
            <div><label className="label">თარიღი</label><input name="date" type="date" defaultValue={w.date || ""} className="input" /></div>
            <div><label className="label">დრო</label><input name="time" type="time" defaultValue={w.time || ""} className="input" /></div>
            <div><label className="label">ლოკაცია</label><input name="venue" defaultValue={w.venue || ""} className="input" /></div>
            <div><label className="label">ქალაქი</label><input name="city" defaultValue={w.city || ""} className="input" /></div>
            <div className="col-span-2"><label className="label">Google Maps ბმული</label><input name="map_url" defaultValue={w.map_url || ""} className="input" placeholder="https://maps.app.goo.gl/…" /></div>
            <div><label className="label">RSVP ბოლო ვადა</label><input name="rsvp_deadline" type="date" defaultValue={w.rsvp_deadline || ""} className="input" /></div>
          </div>
          <div><label className="label">მისასალმებელი ტექსტი</label><textarea rows={2} className="input" value={c.intro} onChange={(e) => setC({ ...c, intro: e.target.value })} /></div>
          <div><label className="label">დასასრული (ხელმოწერა)</label><input className="input" value={c.closing} onChange={(e) => setC({ ...c, closing: e.target.value })} /></div>
        </Section>

        <Section title="დიზაინი">
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {Object.entries(DESIGNS).map(([k, d]) => (
              <button type="button" key={k} onClick={() => setT({ ...t, design: k as Theme["design"] })} className={`rounded-xl border-2 p-3 text-left text-sm ${t.design === k ? "border-rose-brand" : "border-transparent"}`} style={{ background: d.bg, color: d.fg }}>
                <span className="font-serif">ა & გ</span><br />{d.name}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><label className="label">შრიფტი</label><select className="input" value={t.font} onChange={(e) => setT({ ...t, font: e.target.value as Theme["font"] })}><option value="serif">კლასიკური (serif)</option><option value="sans">თანამედროვე (sans)</option></select></div>
            <div><label className="label">შესვლის ეფექტი</label><select className="input" value={t.entry} onChange={(e) => setT({ ...t, entry: e.target.value as Theme["entry"] })}><option value="envelope">კონვერტი</option><option value="gates">ჭიშკარი</option><option value="none">გარეშე</option></select></div>
            <div><label className="label">აქცენტის ფერი</label><input type="color" className="input h-10 p-1" value={t.accent} onChange={(e) => setT({ ...t, accent: e.target.value })} /></div>
          </div>
        </Section>

        <Section title="დღის განრიგი">
          {c.timeline.map((x, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 rounded-xl bg-stone-50 p-2">
              <input className="input col-span-2" value={x.icon} onChange={(e) => setTL(i, { icon: e.target.value })} />
              <input className="input col-span-6" placeholder="სახელი" value={x.title} onChange={(e) => setTL(i, { title: e.target.value })} />
              <input className="input col-span-3" type="time" value={x.time} onChange={(e) => setTL(i, { time: e.target.value })} />
              <button type="button" className="col-span-1 text-stone-400 hover:text-red-500" onClick={() => setC({ ...c, timeline: c.timeline.filter((_, j) => j !== i) })}>✕</button>
              <input className="input col-span-12" placeholder="ადგილი" value={x.place} onChange={(e) => setTL(i, { place: e.target.value })} />
              <input className="input col-span-12" placeholder="აღწერა" value={x.desc} onChange={(e) => setTL(i, { desc: e.target.value })} />
            </div>
          ))}
          <button type="button" className="btn-ghost btn-sm" onClick={() => setC({ ...c, timeline: [...c.timeline, { icon: "🥂", title: "", time: "", place: "", desc: "" }] })}>+ ღონისძიება</button>
        </Section>

        <Section title="ჩვენი ისტორია">
          {c.story.map((x, i) => (
            <div key={i} className="space-y-2 rounded-xl bg-stone-50 p-2">
              <div className="flex gap-2"><input className="input" placeholder="სათაური" value={x.title} onChange={(e) => setStory(i, { title: e.target.value })} /><input className="input w-36" placeholder="წელი/თარიღი" value={x.date || ""} onChange={(e) => setStory(i, { date: e.target.value })} />
                <button type="button" className="text-stone-400 hover:text-red-500" onClick={() => setC({ ...c, story: c.story.filter((_, j) => j !== i) })}>✕</button></div>
              <textarea className="input" rows={2} placeholder="ტექსტი" value={x.text} onChange={(e) => setStory(i, { text: e.target.value })} />
            </div>
          ))}
          <button type="button" className="btn-ghost btn-sm" onClick={() => setC({ ...c, story: [...c.story, { title: "", text: "" }] })}>+ მომენტი</button>
        </Section>

        <Section title="დრესკოდი">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">სტილი</label><input className="input" placeholder="კოქტეილი" value={c.dresscode.style} onChange={(e) => dc("style", e.target.value)} /></div>
            <div><label className="label">სასურველი ფერები (მძიმით)</label><input className="input" placeholder="კრემისფერი, მუქი ლურჯი" value={c.dresscode.colors} onChange={(e) => dc("colors", e.target.value)} /></div>
            <div className="col-span-2"><label className="label">აღწერა</label><textarea rows={2} className="input" value={c.dresscode.text} onChange={(e) => dc("text", e.target.value)} /></div>
            <div><label className="label">ქალბატონებისთვის</label><input className="input" value={c.dresscode.women} onChange={(e) => dc("women", e.target.value)} /></div>
            <div><label className="label">მამაკაცებისთვის</label><input className="input" value={c.dresscode.men} onChange={(e) => dc("men", e.target.value)} /></div>
            <div className="col-span-2"><label className="label">გთხოვთ მოერიდოთ (მძიმით)</label><input className="input" placeholder="თეთრი" value={c.dresscode.avoid} onChange={(e) => dc("avoid", e.target.value)} /></div>
          </div>
        </Section>

        <Section title={`ფოტო გალერეა (${gallery.length})`}>
          <div className="grid grid-cols-3 gap-2 md:grid-cols-5">
            {gallery.map((p) => (
              <div key={p.id} className="group relative"><img src={mediaUrl("gallery", p.file)} alt="" className="aspect-square w-full rounded-lg object-cover" />
                <button type="button" onClick={() => start(() => deleteGalleryPhoto(p.id))} className="absolute right-1 top-1 hidden rounded bg-white/90 px-1.5 text-xs group-hover:block">✕</button></div>
            ))}
          </div>
          <input type="file" accept="image/*" multiple className="input" onChange={(e) => upload(e.target.files, "gallery")} disabled={uploading} />
          {uploading && <p className="text-xs text-stone-500">იტვირთება…</p>}{failed.map((x) => <p key={x} className="text-xs text-red-600">{x}</p>)}
        </Section>

        <Section title="მუსიკა">
          <p className="text-xs text-stone-500">ჩაირთვება კონვერტის გახსნისას (ატვირთვის შემდეგ დააჭირეთ „შენახვას“). ატვირთეთ mp3 ან ჩასვით პირდაპირი ბმული აუდიო ფაილზე.</p>
          <input className="input" placeholder="https://…/song.mp3" value={c.music_url} onChange={(e) => setC({ ...c, music_url: e.target.value })} />
          <input type="file" accept="audio/mpeg,audio/mp4" className="input" onChange={(e) => upload(e.target.files, "music")} disabled={uploading} />
          {uploading && <p className="text-xs text-stone-500">იტვირთება…</p>}{failed.map((x) => <p key={x} className="text-xs text-red-600">{x}</p>)}
          {c.music_url && <audio controls src={c.music_url} className="w-full" />}
        </Section>
      </div>

      <div className="space-y-4">
        <div className="card space-y-3 lg:sticky lg:top-4">
          <label className="flex items-center gap-2 font-medium"><input type="checkbox" name="published" defaultChecked={w.published} className="h-4 w-4" /> გამოქვეყნებული</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={c.show_table} onChange={(e) => setC({ ...c, show_table: e.target.checked })} /> მაგიდის ნომერი პერსონალურ მოსაწვევზე</label>
          <div><label className="label">პაროლი (არასავალდებულო)</label><input name="password" defaultValue={w.password || ""} className="input" placeholder="ზოგადი ბმულისთვის" /></div>
          {state?.ok && <p className="text-sm text-emerald-700">{state.ok}</p>}{state?.error && <p className="text-sm text-red-600">{state.error}</p>}
          <button className="btn w-full" disabled={pending || uploading}>{pending ? "ინახება…" : "შენახვა"}</button>
          <hr className="border-stone-200" />
          <p className="text-xs text-stone-500">ზოგადი ბმული</p>
          <div className="flex gap-2"><input readOnly value={url} className="input text-xs" /><button type="button" className="btn-ghost btn-sm" onClick={async () => { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? "✓" : "კოპ."}</button></div>
          <img src={qr} alt="QR" className="mx-auto w-40" />
          <a href={qr} download="invitation-qr.png" className="block text-center text-xs text-rose-brand">QR-ის ჩამოტვირთვა</a>
          <p className="text-xs text-stone-500">პერსონალური ბმულები (სტუმრის სახელით, მაგიდით) — სტუმრების გვერდზე.</p>
        </div>
      </div>
    </form>
  );
}
