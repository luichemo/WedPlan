"use client";
import Link from "next/link";
import { Check } from "lucide-react";
import Loading from "@/components/Loading";
import { Figures, Head, SeatKey } from "@/components/Page";
import { TableTop } from "@/components/Print";
import { useQuery } from "@/lib/data";
import { useWedding } from "@/lib/session";
import { loadAll, seatsOf, tableSeats, weddingStats } from "@/lib/stats";
import { geDate, isoDay, money } from "@/lib/util";

export default function Overview() {
  const { w } = useWedding();
  const { data, error } = useQuery(() => loadAll(w));
  if (!data) return <Loading error={error} />;
  const s = weddingStats(w, data);
  const today = isoDay();
  const next = data.tasks.filter((t) => !t.done).slice(0, 6);
  const guests = data.guests.filter((g) => g.rsvp !== "no").map((g) => ({ name: g.name, rsvp: g.rsvp, seats: seatsOf(g), table_id: g.table_id }));
  const steps = [
    { done: s.guests > 0, label: "დაამატეთ სტუმრები", href: "/dashboard/guests" },
    { done: !!w.published, label: "გამოაქვეყნეთ მოსაწვევი", href: "/dashboard/invitation" },
    { done: s.telegram > 0, label: "მიაბით სტუმრები Telegram-ს", href: "/dashboard/telegram" },
    { done: s.tasks.total > 0, label: "ჩატვირთეთ ჩეკლისტი", href: "/dashboard/checklist" },
    { done: s.tables.n > 0, label: "შექმენით მაგიდები", href: "/dashboard/seating" },
  ];
  const share = (v: number) => `${s.budget.total ? Math.min(100, (v / Math.max(s.budget.total, s.budget.actual)) * 100) : 0}%`;
  return (
    <div className="space-y-6">
      <Head title={s.days !== null ? (s.days > 0 ? `ქორწილამდე ${s.days} დღე` : s.days === 0 ? "დღეს თქვენი დღეა" : "გილოცავთ") : "მიუთითეთ თარიღი"}
        sub={[geDate(w.date), w.time, w.venue].filter(Boolean).join(" · ")} />

      <Figures items={[
        { href: "/dashboard/guests", label: "დადასტურებული", value: s.people, sub: `მოწვეულია ${s.invited}` },
        { href: "/dashboard/guests", label: "უპასუხო", value: s.pending + s.maybe, sub: `ვერ მოდის ${s.no}` },
        { href: "/dashboard/budget", label: "დახარჯული", value: money(s.budget.actual), sub: s.budget.left < 0 ? <span className="text-bad">გადაცილება {money(-s.budget.left)}</span> : `დარჩა ${money(s.budget.left)}` },
        { href: "/dashboard/checklist", label: "ჩეკლისტი", value: `${s.tasks.done}/${s.tasks.total}`, sub: s.tasks.overdue ? <span className="text-bad">ვადაგადაცილებული {s.tasks.overdue}</span> : "ყველაფერი დროზეა" },
      ]} />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          <section className="card flex flex-1 flex-col">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 className="h2"><Link href="/dashboard/seating" className="underline-offset-4 hover:underline">მაგიდები</Link></h2>
              <p className="num text-[13px] text-soft">{s.tables.n} მაგიდა, {s.tables.cap} ადგილი, დაუსმელი {s.tables.unseated}</p>
            </div>
            {data.tables.length ? <>
              <div className="flex flex-1 flex-wrap content-center items-end justify-center gap-x-6 gap-y-6 py-6 sm:gap-x-10">
                {data.tables.map((t) => {
                  const { seats, used } = tableSeats(t, guests);
                  return (
                    <figure key={t.id} className={`max-w-full text-center ${t.shape === "long" ? "w-72" : t.shape === "rect" ? "w-44" : "w-32 sm:w-40"}`}>
                      <TableTop shape={t.shape} seats={seats} label={`${t.name}: ${used}/${t.capacity}`} className="w-full" />
                      <figcaption className="mt-2 truncate text-[13px]">{t.name} <span className={`num ${used > t.capacity ? "text-bad" : "text-faint"}`}>{used}/{t.capacity}</span></figcaption>
                    </figure>
                  );
                })}
              </div>
              <SeatKey className="border-t border-line pt-4" />
            </> : (
              <div className="grid flex-1 place-items-center py-10 text-center"><div>
                <TableTop shape="round" seats={Array.from({ length: 10 }, () => ({ state: "free" }))} className="mx-auto w-40" />
                <p className="mt-4 text-sm text-soft">მაგიდები ჯერ არ არის</p><Link className="link mt-1 inline-block text-sm" href="/dashboard/seating">მაგიდების დამატება</Link>
              </div></div>
            )}
          </section>
          <section className="card">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 className="h2">ბიუჯეტი</h2>
              <p className="num text-[13px] text-soft">{money(s.budget.actual)} / {money(s.budget.total)}</p>
            </div>
            <div className="mt-4 flex h-3 gap-0.5 overflow-hidden rounded bg-raised">
              <div className="bg-print" style={{ width: share(s.budget.paid) }} />
              <div className="bg-print/35" style={{ width: share(s.budget.actual - s.budget.paid) }} />
            </div>
            <ul className="num mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-soft">
              <li className="flex items-center gap-2"><i className="size-2 rounded-full bg-print" />გადახდილი {money(s.budget.paid)}</li>
              <li className="flex items-center gap-2"><i className="size-2 rounded-full bg-print/35" />გადასახდელი {money(s.budget.actual - s.budget.paid)}</li>
            </ul>
            <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-line pt-4">
              <h2 className="h2">Telegram</h2>
              <p className="num text-[13px] text-soft">მიბმულია {s.telegram} / {s.guests} სტუმარი</p>
            </div>
          </section>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <section className="card">
            <h2 className="h2">მომდევნო დავალებები</h2>
            {next.length ? (
              <ul className="mt-2 divide-y divide-line text-sm">{next.map((t) => (
                <li key={t.id} className="flex justify-between gap-4 py-3 leading-5"><span>{t.title}</span><span className={`num shrink-0 ${t.due_date && t.due_date < today ? "text-bad" : "text-faint"}`}>{geDate(t.due_date, false)}</span></li>))}</ul>
            ) : <p className="mt-2 text-sm text-soft">დავალებები ჯერ არ არის</p>}
            <Link className="link mt-3 inline-block text-sm" href="/dashboard/checklist">ჩეკლისტი</Link>
          </section>
          <section className="card flex-1">
            <h2 className="h2">შემდეგი ნაბიჯები</h2>
            <ul className="mt-2">
              {steps.map((x) => (
                <li key={x.label}><Link href={x.href} className="-mx-2 flex h-9 items-center gap-2.5 rounded-lg px-2 text-sm transition-colors hover:bg-raised">
                  <span className={`grid size-4 shrink-0 place-items-center rounded-full border ${x.done ? "border-print bg-print text-on-print" : "border-edge"}`}>{x.done && <Check size={11} strokeWidth={2.5} />}</span>
                  <span className={x.done ? "text-faint" : ""}>{x.label}</span></Link></li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
