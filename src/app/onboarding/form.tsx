"use client";
import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { createWedding, logout, type FormState } from "@/lib/actions/auth";
import { Paper } from "@/components/Print";
import Split from "@/components/Split";

export default function OnboardingForm({ name }: { name: string }) {
  const router = useRouter();
  const [names, setNames] = useState({ partner1: "", partner2: "" });
  const [state, action, pending] = useActionState(async (s: FormState, f: FormData) => {
    const r = await createWedding(s, f);
    if (r?.ok) router.replace("/dashboard");
    return r;
  }, undefined);
  const field = (k: "partner1" | "partner2") => ({ name: k, value: names[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setNames({ ...names, [k]: e.target.value }) });
  return (
    <Split onCloth={
      <Paper className="paper w-[264px] px-3 py-6 text-center lg:w-[340px] lg:-rotate-3 lg:py-14" width={26}>
        <p className="break-words font-serif text-[28px] leading-[1.2] text-print lg:text-[40px]">{names.partner1 || "ანა"}<span className="block text-xl lg:text-2xl lg:leading-9">&</span>{names.partner2 || "გიორგი"}</p>
      </Paper>
    }>
      <div className="w-full max-w-[440px]">
        <h1 className="text-[28px] font-medium leading-9">თქვენი ქორწილის დეტალები</h1>
        <p className="mt-2 text-sm leading-6 text-soft">{name}, რამდენიმე ველი და დაფა მზადაა. ყველაფრის შეცვლა მოგვიანებითაც შეიძლება.</p>
        <form action={action} className="mt-8 grid grid-cols-2 gap-x-3 gap-y-4">
          <div><label className="label" htmlFor="p1">პატარძალი / სასიძო</label><input id="p1" {...field("partner1")} className="input" required placeholder="ანა" /></div>
          <div><label className="label" htmlFor="p2">მეორე სახელი</label><input id="p2" {...field("partner2")} className="input" required placeholder="გიორგი" /></div>
          <div><label className="label" htmlFor="date">თარიღი</label><input id="date" name="date" type="date" className="input" /></div>
          <div><label className="label" htmlFor="time">დრო</label><input id="time" name="time" type="time" className="input" /></div>
          <div><label className="label" htmlFor="venue">ლოკაცია</label><input id="venue" name="venue" className="input" placeholder="დარბაზის სახელი" /></div>
          <div><label className="label" htmlFor="city">ქალაქი</label><input id="city" name="city" className="input" placeholder="თბილისი" /></div>
          <div className="col-span-2"><label className="label" htmlFor="budget">სავარაუდო ბიუჯეტი (₾)</label><input id="budget" name="budget" type="number" min="0" className="input" placeholder="30000" /></div>
          {state?.error && <p role="alert" className="col-span-2 text-sm text-bad">{state.error}</p>}
          <button className="btn col-span-2 mt-2" disabled={pending}>დაფის შექმნა</button>
        </form>
        <button className="link mt-6 text-sm text-soft" onClick={async () => { await logout(); router.replace("/login"); }}>გასვლა</button>
      </div>
    </Split>
  );
}
