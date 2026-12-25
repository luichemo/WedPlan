"use client";
import Link from "next/link";
import Loading from "@/components/Loading";
import { useQuery } from "@/lib/data";
import { useWedding } from "@/lib/session";
import { loadAll, weddingStats } from "@/lib/stats";
import { geDate, money } from "@/lib/util";

function Stat({ label, value, sub, href }: { label: string; value: string | number; sub?: string; href: string }) {
  return (
    <Link href={href} className="card transition hover:shadow-md">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {sub && <p className="mt-1 text-xs text-stone-500">{sub}</p>}
    </Link>
  );
}

export default function Overview() {
  const { w } = useWedding();
  const { data, error } = useQuery(() => loadAll(w));
  if (!data) return <Loading error={error} />;
  const s = weddingStats(w, data);
  const next = data.tasks.filter((t) => !t.done).slice(0, 5);
  const steps = [
    { done: s.guests > 0, label: "დაამატეთ სტუმრები", href: "/dashboard/guests" },
    { done: !!w.published, label: "გამოაქვეყნეთ მოსაწვევი", href: "/dashboard/invitation" },
    { done: s.telegram > 0, label: "მიაბით სტუმრები Telegram-ს", href: "/dashboard/telegram" },
    { done: s.tasks.total > 0, label: "ჩატვირთეთ ჩეკლისტი", href: "/dashboard/checklist" },
    { done: s.tables.n > 0, label: "შექმენით მაგიდები", href: "/dashboard/seating" },
  ];
  const pct = s.budget.total ? Math.min(100, Math.round((s.budget.actual / s.budget.total) * 100)) : 0;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="h1">{s.days !== null ? (s.days > 0 ? `ქორწილამდე ${s.days} დღე` : s.days === 0 ? "დღეს თქვენი დღეა! 💍" : "გილოცავთ! 🎉") : "მიუთითეთ თარიღი"}</h1>
        <p className="text-sm text-stone-600">{geDate(w.date)}{w.time ? ` · ${w.time}` : ""}{w.venue ? ` · ${w.venue}` : ""}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat href="/dashboard/guests" label="დადასტურებული" value={s.people} sub={`${s.yes} პასუხი · მოწვეული ${s.invited}`} />
        <Stat href="/dashboard/guests" label="უპასუხო" value={s.pending + s.maybe} sub={`ვერ მოდის ${s.no}`} />
        <Stat href="/dashboard/budget" label="დახარჯული" value={money(s.budget.actual)} sub={`დარჩა ${money(s.budget.left)}`} />
        <Stat href="/dashboard/checklist" label="ჩეკლისტი" value={`${s.tasks.done}/${s.tasks.total}`} sub={s.tasks.overdue ? `⚠️ ვადაგადაცილებული ${s.tasks.overdue}` : "ყველაფერი დროზეა"} />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card lg:col-span-1">
          <h2 className="font-semibold">შემდეგი ნაბიჯები</h2>
          <ul className="mt-3 space-y-2">
            {steps.map((x) => (
              <li key={x.label}><Link href={x.href} className="flex items-center gap-2 text-sm"><span>{x.done ? "✅" : "⬜"}</span><span className={x.done ? "text-stone-400 line-through" : ""}>{x.label}</span></Link></li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h2 className="font-semibold">ბიუჯეტი</h2>
          <div className="mt-3 h-2 rounded-full bg-stone-100"><div className="h-2 rounded-full bg-rose-brand" style={{ width: `${pct}%` }} /></div>
          <p className="mt-2 text-sm text-stone-600">{money(s.budget.actual)} / {money(s.budget.total)} · გადახდილი {money(s.budget.paid)}</p>
          <h2 className="mt-5 font-semibold">მაგიდები</h2>
          <p className="mt-1 text-sm text-stone-600">{s.tables.n} მაგიდა · {s.tables.cap} ადგილი · დაუსმელი {s.tables.unseated}</p>
          <h2 className="mt-5 font-semibold">Telegram</h2>
          <p className="mt-1 text-sm text-stone-600">მიბმულია {s.telegram} / {s.guests} სტუმარი</p>
        </div>
        <div className="card">
          <h2 className="font-semibold">მომდევნო დავალებები</h2>
          {next.length ? (
            <ul className="mt-3 space-y-2 text-sm">{next.map((t) => <li key={t.id} className="flex justify-between gap-2"><span>{t.title}</span><span className="shrink-0 text-stone-500">{t.due_date}</span></li>)}</ul>
          ) : <p className="mt-3 text-sm text-stone-500">დავალებები ჯერ არ არის. <Link className="text-rose-brand" href="/dashboard/checklist">ჩეკლისტი →</Link></p>}
        </div>
      </div>
    </div>
  );
}
