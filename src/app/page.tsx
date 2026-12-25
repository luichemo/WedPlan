"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { sb } from "@/lib/supabase";

const FEATURES = [
  ["👥", "სტუმრები & RSVP", "სია, ჯგუფები, პერსონალური ბმულები, დასწრების დადასტურება"],
  ["💌", "ონლაინ მოსაწვევი", "კონვერტი, ისტორია, განრიგი, რუკა, დრესკოდი, მილოცვები, მუსიკა"],
  ["✈️", "Telegram", "მოსაწვევი, შეხსენებები და RSVP ღილაკები პირდაპირ Telegram-ში"],
  ["🪑", "მაგიდები", "გადაათრიეთ სტუმრები მაგიდებზე, მაგიდის ნომერი მოსაწვევზე"],
  ["💰", "ბიუჯეტი", "დაგეგმილი, დახარჯული, გადახდილი — კატეგორიებით"],
  ["✅", "ჩეკლისტი", "რეკომენდებული დავალებები თქვენი თარიღიდან გამომდინარე"],
  ["📸", "სტუმრების ფოტოები", "QR კოდით ატვირთვა, მოდერაცია, ერთიანი გალერეა"],
  ["✨", "AI ასისტენტი", "ჰკითხეთ ქართულად: ვინ არ უპასუხა, რა დარჩა გადასახდელი"],
];

export default function Home() {
  const [u, setU] = useState(false);
  useEffect(() => { sb.auth.getSession().then(({ data }) => setU(!!data.session)); }, []);
  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <header className="flex items-center justify-between">
        <span className="font-serif text-xl">💍 ჩვენი ქორწილი</span>
        <nav className="flex gap-2">
          {u ? <Link className="btn" href="/dashboard">დაფა</Link> : <><Link className="btn-ghost" href="/login">შესვლა</Link><Link className="btn" href="/register">დაწყება</Link></>}
        </nav>
      </header>
      <section className="py-16 text-center">
        <h1 className="font-serif text-4xl font-semibold leading-tight md:text-5xl">დაგეგმეთ ქორწილი<br />მშვიდად, ერთ ადგილას</h1>
        <p className="mx-auto mt-4 max-w-xl text-stone-600">სტუმრების სია, ონლაინ მოსაწვევი, Telegram შეტყობინებები, მაგიდები, ბიუჯეტი და ჩეკლისტი.</p>
        <Link className="btn mt-8 px-6 py-3 text-base" href={u ? "/dashboard" : "/register"}>დაიწყეთ</Link>
      </section>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(([i, t, d]) => (
          <div key={t} className="card"><div className="text-2xl">{i}</div><h3 className="mt-2 font-semibold">{t}</h3><p className="mt-1 text-sm text-stone-600">{d}</p></div>
        ))}
      </section>
    </main>
  );
}
