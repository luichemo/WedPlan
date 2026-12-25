"use client";
import { useQuery } from "@/lib/data";
import { assistantReady } from "@/lib/assistant";
import Chat from "./chat";

export default function Page() {
  const { data: ai } = useQuery(() => assistantReady());
  return (
    <div className="space-y-4">
      <div><h1 className="h1">AI ასისტენტი ✨</h1><p className="text-sm text-stone-600">ჰკითხეთ თქვენი დაგეგმვის შესახებ. ასისტენტი მონაცემებს კითხულობს, მაგრამ არაფერს ცვლის.</p></div>
      <Chat ai={ai !== false} />
    </div>
  );
}
