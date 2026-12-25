"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Armchair, Camera, LayoutDashboard, ListChecks, LogOut, Mail, Menu, MessageCircle, Send, Settings, Users, Wallet, X } from "lucide-react";
import { logout } from "@/lib/actions/auth";
import { ThemeSwitch } from "@/lib/theme";

const ITEMS = [
  ["/dashboard", LayoutDashboard, "მიმოხილვა"], ["/dashboard/guests", Users, "სტუმრები"], ["/dashboard/invitation", Mail, "მოსაწვევი"],
  ["/dashboard/telegram", Send, "Telegram"], ["/dashboard/seating", Armchair, "მაგიდები"], ["/dashboard/budget", Wallet, "ბიუჯეტი"],
  ["/dashboard/checklist", ListChecks, "ჩეკლისტი"], ["/dashboard/photos", Camera, "ფოტოები"], ["/dashboard/assistant", MessageCircle, "ასისტენტი"],
  ["/dashboard/settings", Settings, "პარამეტრები"],
] as const;
/** The pages used most sit in the bar at the bottom of a phone; the rest are behind "მენიუ". */
const BAR = [ITEMS[0], ITEMS[1], ITEMS[4], ITEMS[5]];

function useActive() {
  const p = usePathname().replace(/\/$/, "");
  return (href: string) => (href === "/dashboard" ? p === href : p.startsWith(href));
}

function List({ onGo }: { onGo?: () => void }) {
  const active = useActive();
  return ITEMS.map(([href, Icon, label]) => (
    <Link key={href} href={href} onClick={onGo} aria-current={active(href) ? "page" : undefined}
      className={`flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors max-md:h-11 max-md:text-base ${active(href) ? "bg-raised font-medium text-ink shadow-[inset_0_0_0_1px_var(--line)]" : "text-soft hover:bg-raised hover:text-ink"}`}>
      <Icon size={18} strokeWidth={1.5} className={`shrink-0 ${active(href) ? "text-print" : "text-faint"}`} />{label}
    </Link>
  ));
}

export function SideNav() {
  return <nav className="flex flex-col gap-0.5"><List /></nav>;
}

export function PhoneNav({ user }: { user: string }) {
  const active = useActive();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", esc); };
  }, [open]);
  const cell = "flex h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] leading-4";
  return (
    <div className="md:hidden">
      {open && (
        <div className="fixed inset-0 z-40 bg-black/40" onClick={() => setOpen(false)}>
          <div role="dialog" aria-label="მენიუ" onClick={(e) => e.stopPropagation()} className="rise absolute inset-x-0 bottom-0 rounded-t-[20px] bg-surface px-3 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3">
            <div className="mb-1 flex h-10 items-center justify-between pl-2.5"><span className="text-[13px] text-faint">{user}</span><button className="icon-btn size-10" aria-label="დახურვა" onClick={() => setOpen(false)}><X size={18} strokeWidth={1.5} /></button></div>
            <nav className="grid grid-cols-2 gap-1"><List onGo={() => setOpen(false)} /></nav>
            <ThemeSwitch className="mt-2 [&>button]:h-9" />
            <button onClick={() => logout()} className="mt-2 flex h-11 w-full items-center gap-2.5 border-t border-line px-2.5 pt-1 text-base text-soft"><LogOut size={18} strokeWidth={1.5} className="text-faint" />გასვლა</button>
          </div>
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
        {BAR.map(([href, Icon, label]) => (
          <Link key={href} href={href} aria-current={active(href) ? "page" : undefined} className={`${cell} ${active(href) ? "font-medium text-print" : "text-faint"}`}><Icon size={18} strokeWidth={1.5} />{label}</Link>
        ))}
        <button onClick={() => setOpen(true)} aria-expanded={open} className={`${cell} ${BAR.some(([h]) => active(h)) ? "text-faint" : "font-medium text-print"}`}><Menu size={18} strokeWidth={1.5} />მენიუ</button>
      </nav>
    </div>
  );
}
