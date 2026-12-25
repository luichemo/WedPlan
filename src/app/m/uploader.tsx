"use client";
import { useState } from "react";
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
    setMsg([r.ok ? `ატვირთულია ${r.ok} ფაილი${r.pending ? " — გამოჩნდება მასპინძლების დამტკიცების შემდეგ" : ""} 🎉` : "", ...r.errors].filter(Boolean).join("\n"));
    setFiles([]); refresh();
  }
  return (
    <div className="card space-y-3">
      <input className="input" placeholder="თქვენი სახელი (არასავალდებულო)" value={name} onChange={(e) => setName(e.target.value)} />
      <label className="block cursor-pointer rounded-xl border-2 border-dashed border-stone-300 p-6 text-center text-sm text-stone-600">
        {files.length ? `${files.length} ფაილი არჩეულია` : "📷 აირჩიეთ ფოტოები ან ვიდეოები"}
        <input type="file" accept="image/*,video/*" multiple className="hidden" onChange={(e) => { setFiles(Array.from(e.target.files || [])); e.target.value = ""; }} />
      </label>
      <button className="btn w-full" disabled={!!busy || !files.length} onClick={send}>{busy || "ატვირთვა"}</button>
      {msg && <p className="whitespace-pre-wrap text-center text-sm">{msg}</p>}
    </div>
  );
}
