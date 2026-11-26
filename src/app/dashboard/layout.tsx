import Link from "next/link";
import Nav from "@/components/Nav";
import { requireWedding } from "@/lib/auth";
import { logout } from "@/app/actions/auth";

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const { user, w } = await requireWedding();
  return (
    <div className="min-h-screen md:flex">
      <aside className="border-b border-stone-200 bg-white p-3 md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:border-b-0 md:border-r md:p-4">
        <div className="mb-3 flex items-center justify-between md:mb-6 md:block">
          <Link href="/dashboard" className="font-serif text-lg">💍 {w.partner1} & {w.partner2}</Link>
          <form action={logout} className="md:mt-1"><button className="text-xs text-stone-500 hover:underline">{user.name} · გასვლა</button></form>
        </div>
        <Nav />
      </aside>
      <main className="mx-auto w-full max-w-6xl p-4 md:p-8">{children}</main>
    </div>
  );
}
