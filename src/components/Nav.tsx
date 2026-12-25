"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  ["/dashboard", "🏠", "მიმოხილვა"], ["/dashboard/guests", "👥", "სტუმრები"], ["/dashboard/invitation", "💌", "მოსაწვევი"],
  ["/dashboard/telegram", "✈️", "Telegram"], ["/dashboard/seating", "🪑", "მაგიდები"], ["/dashboard/budget", "💰", "ბიუჯეტი"],
  ["/dashboard/checklist", "✅", "ჩეკლისტი"], ["/dashboard/photos", "📸", "ფოტოები"], ["/dashboard/assistant", "✨", "ასისტენტი"],
  ["/dashboard/settings", "⚙️", "პარამეტრები"],
];

export default function Nav() {
  const p = usePathname().replace(/\/$/, "");
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col">
      {ITEMS.map(([href, icon, label]) => {
        const active = href === "/dashboard" ? p === href : p.startsWith(href);
        return (
          <Link key={href} href={href} className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm ${active ? "bg-rose-brand/10 font-semibold text-rose-brand" : "text-stone-700 hover:bg-stone-100"}`}>
            <span>{icon}</span>{label}
          </Link>
        );
      })}
    </nav>
  );
}
