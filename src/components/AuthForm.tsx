"use client";
import { useActionState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { login, register, type FormState } from "@/lib/actions/auth";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(async (s: FormState, f: FormData) => {
    const r = await (mode === "login" ? login : register)(s, f);
    if (r?.ok) router.replace("/dashboard");
    return r;
  }, undefined);
  return (
    <div className="mx-auto mt-16 max-w-sm px-4">
      <Link href="/" className="font-serif text-xl">💍 ჩვენი ქორწილი</Link>
      <h1 className="h1 mt-6">{mode === "login" ? "შესვლა" : "ანგარიშის შექმნა"}</h1>
      <form action={formAction} className="card mt-4 space-y-3">
        {mode === "register" && (<div><label className="label">სახელი</label><input name="name" className="input" required /></div>)}
        <div><label className="label">ელფოსტა</label><input name="email" type="email" className="input" required /></div>
        <div><label className="label">პაროლი</label><input name="password" type="password" className="input" required minLength={mode === "register" ? 8 : 1} />
          {mode === "register" && <p className="mt-1 text-xs text-stone-500">მინიმუმ 8 სიმბოლო</p>}</div>
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button className="btn w-full" disabled={pending}>{mode === "login" ? "შესვლა" : "რეგისტრაცია"}</button>
      </form>
      <p className="mt-4 text-center text-sm text-stone-600">
        {mode === "login" ? <>არ გაქვთ ანგარიში? <Link className="text-rose-brand" href="/register">დარეგისტრირდით</Link></> : <>უკვე გაქვთ ანგარიში? <Link className="text-rose-brand" href="/login">შედით</Link></>}
      </p>
    </div>
  );
}
