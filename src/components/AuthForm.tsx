"use client";
import { useActionState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { login, register, type FormState } from "@/lib/actions/auth";
import { Mark } from "./Print";
import Split from "./Split";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(async (s: FormState, f: FormData) => {
    const r = await (mode === "login" ? login : register)(s, f);
    if (r?.ok) router.replace("/dashboard");
    return r;
  }, undefined);
  return (
    <Split>
      <div className="w-full max-w-[360px]">
        <Link href="/" className="inline-block text-print [--cut:var(--surface)]"><Mark>ჩვენი ქორწილი</Mark></Link>
        <h1 className="mt-10 text-[28px] font-medium leading-9">{mode === "login" ? "შესვლა" : "ანგარიშის შექმნა"}</h1>
        <form action={formAction} className="mt-6 space-y-4">
          {mode === "register" && (<div><label className="label" htmlFor="name">სახელი</label><input id="name" name="name" autoComplete="name" className="input" required /></div>)}
          <div><label className="label" htmlFor="email">ელფოსტა</label><input id="email" name="email" type="email" autoComplete="email" className="input" required /></div>
          <div><label className="label" htmlFor="password">პაროლი</label><input id="password" name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} className="input" required minLength={mode === "register" ? 8 : 1} />
            {mode === "register" && <p className="mt-1.5 text-[13px] text-faint">მინიმუმ 8 სიმბოლო</p>}</div>
          {state?.error && <p role="alert" className="text-sm text-bad">{state.error}</p>}
          <button className="btn w-full" disabled={pending}>{mode === "login" ? "შესვლა" : "რეგისტრაცია"}</button>
        </form>
        <p className="mt-6 text-sm text-soft">
          {mode === "login" ? <>არ გაქვთ ანგარიში? <Link className="link" href="/register">დარეგისტრირდით</Link></> : <>უკვე გაქვთ ანგარიში? <Link className="link" href="/login">შედით</Link></>}
        </p>
      </div>
    </Split>
  );
}
