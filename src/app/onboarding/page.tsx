"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Loading from "@/components/Loading";
import { useQuery } from "@/lib/data";
import { loadUser, loadWedding } from "@/lib/session";
import OnboardingForm from "./form";

export default function Page() {
  const router = useRouter();
  const { data, error } = useQuery(async () => {
    const user = await loadUser();
    return { user, go: !user ? "/login" : await loadWedding() ? "/dashboard" : "" };
  });
  const go = data?.go;
  useEffect(() => { if (go) router.replace(go); }, [go, router]);
  if (!data?.user || go) return <Loading error={error} />;
  return <OnboardingForm name={data.user.name} />;
}
