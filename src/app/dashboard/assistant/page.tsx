import Chat from "./chat";
export default function Page() {
  return (
    <div className="space-y-4">
      <div><h1 className="h1">AI ასისტენტი ✨</h1><p className="text-sm text-stone-600">ჰკითხეთ თქვენი დაგეგმვის შესახებ. ასისტენტი მონაცემებს კითხულობს, მაგრამ არაფერს ცვლის.</p></div>
      <Chat ai={!!process.env.ANTHROPIC_API_KEY} />
    </div>
  );
}
