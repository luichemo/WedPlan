import { redirect } from "next/navigation";
import { requireUser, weddingForUser } from "@/lib/auth";
import OnboardingForm from "./form";

export default async function Page() {
  const u = await requireUser();
  if (weddingForUser(u.id)) redirect("/dashboard");
  return <OnboardingForm name={u.name} />;
}
