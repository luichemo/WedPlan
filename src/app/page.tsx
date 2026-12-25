"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Cloth, Hem, Mark, Medallion, Paper, TableTop, type Seat } from "@/components/Print";
import { SeatKey } from "@/components/Page";
import { sb } from "@/lib/supabase";

const FEATURES = [
  ["სტუმრები და პასუხები", "სია, ჯგუფები, პერსონალური ბმულები, დასწრების დადასტურება"],
  ["ონლაინ მოსაწვევი", "კონვერტი, ისტორია, განრიგი, რუკა, დრესკოდი, მილოცვები, მუსიკა"],
  ["Telegram", "მოსაწვევი, შეხსენებები და პასუხის ღილაკები პირდაპირ Telegram-ში"],
  ["მაგიდები", "გადაიყვანეთ სტუმრები მაგიდებზე, მაგიდის ნომერი მოსაწვევზე"],
  ["ბიუჯეტი", "დაგეგმილი, დახარჯული და გადახდილი კატეგორიების მიხედვით"],
  ["ჩეკლისტი", "რეკომენდებული დავალებები თქვენი თარიღიდან გამომდინარე"],
  ["სტუმრების ფოტოები", "ატვირთვა QR კოდით, მოდერაცია, ერთიანი გალერეა"],
  ["ასისტენტი", "ჰკითხეთ ქართულად, ვინ არ უპასუხა და რა დარჩა გადასახდელი"],
];

const seats = (yes: number, wait: number, free: number): Seat[] => [...Array(yes).fill({ state: "yes" }), ...Array(wait).fill({ state: "wait" }), ...Array(free).fill({ state: "free" })];
const SAMPLE = [
  { name: "ნეფე-დედოფალი", shape: "long", seats: seats(14, 0, 0), size: "col-span-2 w-72" },
  { name: "ოჯახი", shape: "round", seats: seats(9, 1, 0), size: "w-36" },
  { name: "ნათესავები", shape: "round", seats: seats(7, 2, 1), size: "w-36" },
  { name: "მეგობრები", shape: "round", seats: seats(6, 4, 0), size: "w-36" },
  { name: "კოლეგები", shape: "round", seats: seats(3, 3, 4), size: "w-36" },
];

export default function Home() {
  const [u, setU] = useState(false);
  useEffect(() => { sb.auth.getSession().then(({ data }) => setU(!!data.session)); }, []);
  return (
    <main>
      <Cloth className="lg:min-h-[max(680px,calc(100svh-72px))]">
        <Medallion className="absolute -z-10 opacity-95 max-lg:-right-64 max-lg:bottom-[-140px] max-lg:w-[680px] lg:right-[-210px] lg:top-[88px] lg:w-[880px] xl:right-[max(-120px,calc(50%-840px))]" />
        <header className="mx-auto flex h-20 max-w-[1280px] items-center justify-between px-5 md:px-8">
          <Mark>ჩვენი ქორწილი</Mark>
          <nav className="flex items-center gap-5 text-sm">
            {u ? <Link className="btn bg-white text-cloth hover:bg-white/90" href="/dashboard">დაფა</Link>
              : <><Link className="underline-offset-4 hover:underline" href="/login">შესვლა</Link><Link className="btn hidden bg-white text-cloth hover:bg-white/90 sm:inline-flex" href="/register">დაწყება</Link></>}
          </nav>
        </header>
        <div className="mx-auto grid grid-cols-1 max-w-[1280px] items-center gap-12 px-5 pb-24 pt-12 md:px-8 lg:min-h-[calc(max(680px,100svh-72px)-80px)] lg:grid-cols-[minmax(0,1fr)_460px] lg:gap-8 lg:pb-32 lg:pt-0">
          <div className="rise max-w-[540px]">
            <h1 className="font-serif text-[40px] font-medium leading-[1.15] md:text-[60px]">მოსაწვევიდან სუფრამდე</h1>
            <p className="mt-6 max-w-[440px] text-base leading-7 text-white/85 md:text-lg md:leading-8">სტუმრების სია, პასუხები, მაგიდები და ბიუჯეტი ერთ დაფაზე, მოსაწვევი კი პირდაპირ <span className="whitespace-nowrap">Telegram-ში</span></p>
            <div className="mt-8">
              <Link className="btn h-12 bg-white px-6 text-base text-cloth hover:bg-white/90" href={u ? "/dashboard" : "/register"}>{u ? "დაფის გახსნა" : "დაწყება"}</Link>
            </div>
          </div>
          <div className="rise justify-self-center [animation-delay:80ms] lg:mt-28 lg:justify-self-start">
            <Paper className="paper w-[300px] -rotate-3 px-4 py-10 text-center sm:w-[340px] sm:py-12" width={30}>
              <p className="text-sm text-soft">გეპატიჟებით</p>
              <p className="mt-6 font-serif text-[40px] leading-[1.2] text-print">ლუკა<span className="block text-2xl leading-9">&</span>მარიამი</p>
              <p className="mt-6 text-sm leading-6">19 ივნისი 2027, 17:00<span className="block text-soft">დარბაზი, "შუაგული" ლეიქსაიდი</span></p>
            </Paper>
          </div>
        </div>
      </Cloth>
      <div className="bg-surface text-print [--cut:var(--surface)]"><Hem /></div>

      <section className="border-b border-line bg-surface">
        <div className="mx-auto grid grid-cols-1 max-w-[1280px] items-center gap-12 px-5 py-16 md:px-8 md:py-24 lg:grid-cols-[360px_minmax(0,1fr)]">
          <div>
            <h2 className="text-[28px] font-medium leading-9">თითო სკამი თითო სტუმარია</h2>
            <p className="mt-4 leading-7 text-soft">როცა სტუმარი მოსაწვევზე დასწრებას ადასტურებს, მისი ადგილი მაგიდასთან ივსება. ერთი შეხედვით ჩანს, ვინ მოდის, ვის ელოდებით და სად დარჩა თავისუფალი სკამი.</p>
            <SeatKey className="mt-6 flex-col" />
          </div>
          <div className="grid grid-cols-2 justify-items-center gap-x-4 gap-y-8 rounded-2xl border border-line bg-page px-2 py-8 sm:px-8 xl:grid-cols-4 xl:[&>:first-child]:col-span-4">
            {SAMPLE.map((t) => (
              <figure key={t.name} className={`max-w-full text-center ${t.size}`}>
                <TableTop shape={t.shape} seats={t.seats} label={t.name} className="mx-auto w-full" />
                <figcaption className="mt-2 text-[13px]">{t.name} <span className="num text-faint">{t.seats.filter((x) => x.state === "yes").length}/{t.seats.length}</span></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-5 py-16 md:px-8 md:py-24">
        <h2 className="text-[28px] font-medium leading-9">რა არის დაფაზე</h2>
        <dl className="mt-8 grid grid-cols-1 gap-x-16 md:grid-cols-2">
          {FEATURES.map(([t, d]) => (
            <div key={t} className="grid gap-1 border-t border-line py-5 sm:grid-cols-[180px_1fr] sm:gap-6"><dt className="font-medium">{t}</dt><dd className="text-sm leading-6 text-soft">{d}</dd></div>
          ))}
        </dl>
      </section>
    </main>
  );
}
