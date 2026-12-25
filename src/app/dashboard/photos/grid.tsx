"use client";
import { useTransition } from "react";
import { approvePhoto, deletePhoto } from "@/lib/actions/photos";
import { mediaUrl } from "@/lib/media";
import type { Photo } from "@/lib/types";

export default function Grid({ photos }: { photos: Photo[] }) {
  const [, start] = useTransition();
  if (!photos.length) return <div className="card text-center text-sm text-stone-500">ფოტოები ჯერ არ არის. დაბეჭდეთ QR და მოათავსეთ მაგიდებზე.</div>;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {photos.map((p) => (
        <div key={p.id} className={`overflow-hidden rounded-xl border bg-white ${p.approved ? "border-stone-200" : "border-amber-400"}`}>
          {p.mime.startsWith("video") ? <video src={mediaUrl("moments", p.file)} className="aspect-square w-full object-cover" controls preload="metadata" /> : <img src={mediaUrl("moments", p.file)} alt="" className="aspect-square w-full object-cover" loading="lazy" />}
          <div className="flex items-center justify-between gap-1 p-2 text-xs">
            <span className="truncate text-stone-500">{p.uploader || "სტუმარი"}</span>
            <span className="flex shrink-0 gap-2">
              {!p.approved && <button onClick={() => start(() => approvePhoto(p.id, true))} className="text-emerald-600">✓</button>}
              {p.approved ? <button onClick={() => start(() => approvePhoto(p.id, false))} className="text-stone-500" title="დამალვა">🙈</button> : null}
              <a href={mediaUrl("moments", p.file, true)} className="text-stone-500">⬇</a>
              <button onClick={() => confirm("წავშალოთ?") && start(() => deletePhoto(p.id))} className="text-red-500">✕</button>
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
