"use client";
import { useTransition } from "react";
import { cancelInvite, removeMember } from "@/app/actions/settings";

export default function Members({ members, invites, me }: { members: { id: number; name: string; email: string; role: string }[]; invites: string[]; me: number }) {
  const [, start] = useTransition();
  return (
    <ul className="divide-y divide-stone-100 text-sm">
      {members.map((m) => (
        <li key={m.id} className="flex justify-between py-2"><span>{m.name} <span className="text-stone-500">{m.email}</span></span>
          <span className="text-stone-500">{m.role === "owner" ? "მფლობელი" : "პარტნიორი"}{m.role !== "owner" && m.id !== me && <button onClick={() => start(() => removeMember(m.id))} className="ml-2 text-red-500">✕</button>}</span></li>
      ))}
      {invites.map((e) => <li key={e} className="flex justify-between py-2 text-stone-500"><span>{e}</span><span>მოლოდინში <button onClick={() => start(() => cancelInvite(e))} className="ml-2 text-red-500">✕</button></span></li>)}
    </ul>
  );
}
