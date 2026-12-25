"use client";
import { Head } from "@/components/Page";
import { useQuery } from "@/lib/data";
import { assistantReady } from "@/lib/assistant";
import Chat from "./chat";

export default function Page() {
  const { data: ai } = useQuery(() => assistantReady());
  return (
    <div className="space-y-6">
      <Head title="ასისტენტი" sub="ჰკითხეთ თქვენი დაგეგმვის შესახებ. ასისტენტი მონაცემებს კითხულობს, მაგრამ არაფერს ცვლის." />
      <Chat ai={ai !== false} />
    </div>
  );
}
