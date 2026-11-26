"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Uploader({ slug }: { slug: string }) {
  const [files, setFiles] = useState<FileList | null>(null); const [name, setName] = useState("");
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(""); const router = useRouter();
  async function send() {
    if (!files?.length) return;
    setBusy(true); setMsg("");
    const fd = new FormData(); fd.set("name", name); for (const f of Array.from(files)) fd.append("files", f);
    const r = await fetch(`/api/moments/${slug}`, { method: "POST", body: fd }).then((r) => r.json()).catch(() => ({ error: "ქსელის შეცდომა" }));
    setBusy(false);
    if (r.error) return setMsg(r.error);
    setMsg(`ატვირთულია ${r.ok} ფაილი${r.pending ? " — გამოჩნდება მასპინძლების დამტკიცების შემდეგ" : ""} 🎉${r.errors?.length ? `\n${r.errors.join("\n")}` : ""}`);
    setFiles(null); router.refresh();
  }
  return (
    <div className="card space-y-3">
      <input className="input" placeholder="თქვენი სახელი (არასავალდებულო)" value={name} onChange={(e) => setName(e.target.value)} />
      <label className="block cursor-pointer rounded-xl border-2 border-dashed border-stone-300 p-6 text-center text-sm text-stone-600">
        {files?.length ? `${files.length} ფაილი არჩეულია` : "📷 აირჩიეთ ფოტოები ან ვიდეოები"}
        <input type="file" accept="image/*,video/*" multiple className="hidden" onChange={(e) => setFiles(e.target.files)} />
      </label>
      <button className="btn w-full" disabled={busy || !files?.length} onClick={send}>{busy ? "იტვირთება…" : "ატვირთვა"}</button>
      {msg && <p className="whitespace-pre-wrap text-center text-sm">{msg}</p>}
    </div>
  );
}
