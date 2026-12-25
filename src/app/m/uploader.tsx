"use client";
import { useState } from "react";
import { ImagePlus } from "lucide-react";
import { refresh } from "@/lib/data";
import { uploadMoments } from "@/lib/media";

export default function Uploader({ slug }: { slug: string }) {
  const [files, setFiles] = useState<File[]>([]); const [name, setName] = useState("");
  const [busy, setBusy] = useState(""); const [msg, setMsg] = useState("");
  async function send() {
    if (!files.length) return;
    setBusy("იტვირთება…"); setMsg("");
    const r = await uploadMoments(slug, name, files, (i, n) => setBusy(`იტვირთება ${i}/${n}…`));
    setBusy("");
    setMsg([r.ok ? `ატვირთულია ${r.ok} ფაილი${r.pending ? ". გამოჩნდება მასპინძლების დამტკიცების შემდეგ" : ""}` : "", ...r.errors].filter(Boolean).join("\n"));
    setFiles([]); refresh();
  }
  return (
    <div className="card space-y-3">
      <label className="grid h-36 place-items-center rounded-xl border border-dashed border-edge bg-page text-center text-sm transition-colors hover:border-print has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-print">
        <span className="grid justify-items-center gap-2"><ImagePlus size={18} strokeWidth={1.5} className="text-print" />{files.length ? `${files.length} ფაილი არჩეულია` : "აირჩიეთ ფოტოები ან ვიდეოები"}</span>
        <input type="file" accept="image/*,video/*" multiple className="sr-only" onChange={(e) => { setFiles(Array.from(e.target.files || [])); e.target.value = ""; }} />
      </label>
      <input className="input h-11 text-base sm:text-sm" placeholder="თქვენი სახელი (არასავალდებულო)" aria-label="თქვენი სახელი" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
      <button className="btn h-11 w-full" disabled={!!busy || !files.length} onClick={send}>{busy || "ატვირთვა"}</button>
      {msg && <p role="status" className="whitespace-pre-wrap text-center text-sm leading-6">{msg}</p>}
    </div>
  );
}
