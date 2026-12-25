"use client";
import { useTransition } from "react";
import { Check, Download, EyeOff, Trash2 } from "lucide-react";
import { approvePhoto, deletePhoto } from "@/lib/actions/photos";
import { mediaUrl } from "@/lib/media";
import type { Photo } from "@/lib/types";

export default function Grid({ photos }: { photos: Photo[] }) {
  const [, start] = useTransition();
  if (!photos.length) return <div className="card py-12 text-center text-sm text-soft">ფოტოები ჯერ არ არის. დაბეჭდეთ QR და მოათავსეთ მაგიდებზე.</div>;
  const act = "icon-btn size-7";
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
      {photos.map((p) => (
        <figure key={p.id} className="overflow-hidden rounded-xl border border-line bg-surface">
          {p.mime.startsWith("video") ? <video src={mediaUrl("moments", p.file)} className="aspect-square w-full object-cover" controls preload="metadata" /> : <img src={mediaUrl("moments", p.file)} alt="" className="aspect-square w-full object-cover" loading="lazy" />}
          <figcaption className="flex items-center justify-between gap-1 py-1.5 pl-3 pr-1.5 text-[13px]">
            <span className="min-w-0 truncate leading-5">{p.uploader || "სტუმარი"}{!p.approved && <span className="block text-warn">მოლოდინში</span>}</span>
            <span className="flex shrink-0">
              {p.approved ? <button onClick={() => start(() => approvePhoto(p.id, false))} title="დამალვა" aria-label="დამალვა" className={act}><EyeOff size={16} strokeWidth={1.5} /></button>
                : <button onClick={() => start(() => approvePhoto(p.id, true))} title="დამტკიცება" aria-label="დამტკიცება" className={`${act} text-good`}><Check size={16} strokeWidth={1.5} /></button>}
              <a href={mediaUrl("moments", p.file, true)} title="ჩამოტვირთვა" aria-label="ჩამოტვირთვა" className={act}><Download size={16} strokeWidth={1.5} /></a>
              <button onClick={() => confirm("წავშალოთ?") && start(() => deletePhoto(p.id))} title="წაშლა" aria-label="წაშლა" className={`${act} hover:text-bad`}><Trash2 size={16} strokeWidth={1.5} /></button>
            </span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
