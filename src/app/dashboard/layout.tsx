"use client";
import Link from "next/link";
import { LogOut } from "lucide-react";
import Loading from "@/components/Loading";
import { PhoneNav, SideNav } from "@/components/Nav";
import Notice from "@/components/Notice";
import { Mark } from "@/components/Print";
import { MemberOnly, useWedding } from "@/lib/session";
import { logout } from "@/lib/actions/auth";
import { ThemeSwitch } from "@/lib/theme";

function Shell({ children }: { children: React.ReactNode }) {
  const { user, w } = useWedding();
  const couple = <Link href="/dashboard" className="block min-w-0 text-print [--cut:var(--surface)]"><Mark>{w.partner1} & {w.partner2}</Mark></Link>;
  return (
    <div className="min-h-svh md:flex">
      <aside className="sticky top-0 hidden h-svh w-[248px] shrink-0 flex-col border-r border-line bg-surface p-4 md:flex">
        <div className="mb-6 flex h-10 items-center px-2">{couple}</div>
        <SideNav />
        <ThemeSwitch compact className="mt-auto mb-3" />
        <div className="flex items-center justify-between border-t border-line pl-2.5 pt-3 text-[13px] text-soft">
          <span className="truncate">{user.name}</span>
          <button onClick={() => logout()} className="icon-btn" title="გასვლა" aria-label="გასვლა"><LogOut size={16} strokeWidth={1.5} /></button>
        </div>
      </aside>
      <header className="flex h-14 items-center border-b border-line bg-surface px-4 md:hidden">{couple}</header>
      <main className="mx-auto w-full min-w-0 max-w-[1440px] px-4 pb-24 pt-6 md:p-8">{children}</main>
      <PhoneNav user={user.name} />
      <Notice />
    </div>
  );
}

export default function DashLayout({ children }: { children: React.ReactNode }) {
  return <MemberOnly fallback={(error) => <Loading error={error} />}><Shell>{children}</Shell></MemberOnly>;
}
