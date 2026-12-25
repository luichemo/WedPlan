"use client";
import Link from "next/link";
import Loading from "@/components/Loading";
import Nav from "@/components/Nav";
import Notice from "@/components/Notice";
import { MemberOnly, useWedding } from "@/lib/session";
import { logout } from "@/lib/actions/auth";

function Shell({ children }: { children: React.ReactNode }) {
  const { user, w } = useWedding();
  return (
    <div className="min-h-screen md:flex">
      <aside className="border-b border-stone-200 bg-white p-3 md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:border-b-0 md:border-r md:p-4">
        <div className="mb-3 flex items-center justify-between md:mb-6 md:block">
          <Link href="/dashboard" className="font-serif text-lg">💍 {w.partner1} & {w.partner2}</Link>
          <div className="md:mt-1"><button onClick={() => logout()} className="text-xs text-stone-500 hover:underline">{user.name} · გასვლა</button></div>
        </div>
        <Nav />
      </aside>
      <main className="mx-auto w-full max-w-6xl p-4 md:p-8">{children}</main>
      <Notice />
    </div>
  );
}

export default function DashLayout({ children }: { children: React.ReactNode }) {
  return <MemberOnly fallback={(error) => <Loading error={error} />}><Shell>{children}</Shell></MemberOnly>;
}
