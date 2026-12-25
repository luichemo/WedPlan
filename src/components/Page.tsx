import Link from "next/link";
import type { ReactNode } from "react";

/** Page title, one line of context and the page's actions. */
export function Head({ title, sub, children }: { title: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="min-w-0"><h1 className="h1">{title}</h1>{sub && <p className="num mt-1 text-sm leading-6 text-soft">{sub}</p>}</div>
      {children}
    </div>
  );
}

/** A row of figures in one sheet, split by hairlines. */
export function Figures({ items }: { items: { label: string; value: ReactNode; sub?: ReactNode; href?: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-[#ececec] lg:grid-cols-4">
      {items.map((x) => (
        <div key={x.label} className={`relative bg-white px-4 py-4 transition-colors sm:px-5 ${x.href ? "hover:bg-page" : ""}`}>
          <dt className="text-[13px] text-soft">{x.href ? <Link href={x.href} className="after:absolute after:inset-0">{x.label}</Link> : x.label}</dt>
          <dd className="num mt-1 text-[22px] font-medium leading-8 sm:text-[28px] sm:leading-9">{x.value}</dd>
          {x.sub && <dd className="num mt-0.5 text-[13px] leading-5 text-faint">{x.sub}</dd>}
        </div>
      ))}
    </dl>
  );
}

export const SEAT_LABELS = [["yes", "დადასტურებული"], ["wait", "უპასუხო"], ["free", "თავისუფალი"]] as const;
export function SeatKey({ className = "" }: { className?: string }) {
  return <ul className={`flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-soft ${className}`}>{SEAT_LABELS.map(([s, l]) => (
    <li key={s} className="flex items-center gap-2"><svg width="18" height="12" aria-hidden><rect className={`seat seat-${s}`} x="1.500" y="1.500" width="15" height="9" rx="4" /></svg>{l}</li>
  ))}</ul>;
}

export function Tabs<T extends string>({ items, value, onChange }: { items: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="flex max-w-full gap-0.5 overflow-x-auto rounded-[10px] bg-raised p-0.5">
      {items.map(([k, l]) => (
        <button key={k} type="button" role="tab" aria-selected={value === k} onClick={() => onChange(k)}
          className={`h-8 shrink-0 whitespace-nowrap rounded-lg px-3 text-[13px] transition-colors ${value === k ? "bg-white font-medium text-ink shadow-[0_0_0_1px_var(--color-line)]" : "text-soft hover:text-ink"}`}>{l}</button>
      ))}
    </div>
  );
}

const TONE = { good: "bg-good", bad: "bg-bad", warn: "bg-warn", print: "bg-print", wait: "border border-print", quiet: "bg-ink/25" } as const;
export type Tone = keyof typeof TONE;
/** The small mark that carries a status next to its words. */
export const Dot = ({ tone }: { tone: Tone }) => <i aria-hidden className={`inline-block size-2 shrink-0 rounded-full ${TONE[tone]}`} />;
