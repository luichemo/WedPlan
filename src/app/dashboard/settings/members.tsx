"use client";
import { useTransition } from "react";
import { X } from "lucide-react";
import { cancelInvite, removeMember } from "@/lib/actions/settings";

export default function Members({ members, invites, me }: { members: { id: string; name: string; email: string; role: string }[]; invites: string[]; me: string }) {
  const [, start] = useTransition();
  const row = "flex min-h-12 items-center gap-3 py-2 text-sm";
  const x = <X size={16} strokeWidth={1.5} />;
  return (
    <ul className="divide-y divide-line border-y border-line">
      {members.map((m) => (
        <li key={m.id} className={row}><span className="min-w-0 flex-1 leading-5">{m.name}<span className="block truncate text-[13px] text-faint">{m.email}</span></span>
          <span className="text-[13px] text-soft">{m.role === "owner" ? "მფლობელი" : "პარტნიორი"}</span>
          {m.role !== "owner" && m.id !== me && <button onClick={() => start(() => removeMember(m.id))} title="წვდომის გაუქმება" aria-label={`${m.name}: წვდომის გაუქმება`} className="icon-btn hover:text-bad">{x}</button>}</li>
      ))}
      {invites.map((e) => <li key={e} className={row}><span className="min-w-0 flex-1 truncate">{e}</span><span className="text-[13px] text-faint">მოლოდინში</span><button onClick={() => start(() => cancelInvite(e))} title="მოწვევის გაუქმება" aria-label={`${e}: მოწვევის გაუქმება`} className="icon-btn hover:text-bad">{x}</button></li>)}
    </ul>
  );
}
