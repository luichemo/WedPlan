"use client";
import { createContext, useContext, useEffect } from "react";
import { useRouter } from "next/navigation";
import { must, sb } from "./supabase";
import { useQuery } from "./data";
import type { Wedding } from "./types";

export type User = { id: string; email: string; name: string };
type Session = { user: User; w: Wedding };

let current: Wedding | null = null;
/** Wedding of the signed-in user, for actions that run outside React. */
export function wedding(): Wedding {
  if (!current) throw new Error("ჯერ შედით ანგარიშში");
  return current;
}

export async function loadUser(): Promise<User | null> {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return null;
  const user = await must(sb.from("profiles").select("id,email,name").eq("id", session.user.id).maybeSingle()) as User | null;
  if (!user) await sb.auth.signOut({ scope: "local" }); // the account was deleted
  return user;
}
export const loadWedding = () => must(sb.from("weddings").select("*").order("id").limit(1).maybeSingle()) as Promise<Wedding | null>;

const Ctx = createContext<Session | null>(null);
export const useWedding = () => useContext(Ctx)!;

/** Lets only wedding members in; everyone else goes to sign-in or onboarding. */
export function MemberOnly({ children, fallback }: { children: React.ReactNode; fallback: (error?: string) => React.ReactNode }) {
  const router = useRouter();
  const { data, error } = useQuery(async () => {
    const user = await loadUser();
    if (!user) return { go: "/login" };
    const w = await loadWedding();
    if (!w) return { go: "/onboarding" };
    current = w;
    return { session: { user, w } };
  });
  const go = data?.go;
  useEffect(() => { if (go) router.replace(go); }, [go, router]);
  useEffect(() => {
    const { data: sub } = sb.auth.onAuthStateChange((e) => { if (e === "SIGNED_OUT") { current = null; router.replace("/login"); } });
    return () => sub.subscription.unsubscribe();
  }, [router]);
  if (!data?.session) return <>{fallback(error)}</>;
  return <Ctx.Provider value={data.session}>{children}</Ctx.Provider>;
}
