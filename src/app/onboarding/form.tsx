"use client";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { createWedding, logout, type FormState } from "@/lib/actions/auth";

export default function OnboardingForm({ name }: { name: string }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(async (s: FormState, f: FormData) => {
    const r = await createWedding(s, f);
    if (r?.ok) router.replace("/dashboard");
    return r;
  }, undefined);
  return (
    <div className="mx-auto mt-12 max-w-lg px-4">
      <h1 className="h1">მოგესალმებით, {name} 💍</h1>
      <p className="mt-1 text-sm text-stone-600">რამდენიმე დეტალი და დაფა მზადაა. ყველაფრის შეცვლა მოგვიანებითაც შეიძლება.</p>
      <form action={action} className="card mt-5 grid grid-cols-2 gap-3">
        <div><label className="label">პატარძალი / სასიძო</label><input name="partner1" className="input" required placeholder="ანა" /></div>
        <div><label className="label">მეორე სახელი</label><input name="partner2" className="input" required placeholder="გიორგი" /></div>
        <div><label className="label">თარიღი</label><input name="date" type="date" className="input" /></div>
        <div><label className="label">დრო</label><input name="time" type="time" className="input" /></div>
        <div><label className="label">ლოკაცია</label><input name="venue" className="input" placeholder="დარბაზის სახელი" /></div>
        <div><label className="label">ქალაქი</label><input name="city" className="input" placeholder="თბილისი" /></div>
        <div className="col-span-2"><label className="label">სავარაუდო ბიუჯეტი (₾)</label><input name="budget" type="number" min="0" className="input" placeholder="30000" /></div>
        {state?.error && <p className="col-span-2 text-sm text-red-600">{state.error}</p>}
        <button className="btn col-span-2" disabled={pending}>დაწყება</button>
      </form>
      <button className="mt-4 text-xs text-stone-500 hover:underline" onClick={async () => { await logout(); router.replace("/login"); }}>გასვლა</button>
    </div>
  );
}
