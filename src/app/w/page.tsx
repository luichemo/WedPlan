import { Suspense } from "react";
import type { Metadata } from "next";
import Loading from "@/components/Loading";
import Guest from "./guest";

// The page is static, so the names in link previews (WhatsApp, Messenger, Telegram) come from the build.
const names = process.env.COUPLE_NAMES?.trim();
const title = names || "გეპატიჟებით ქორწილში 💍", description = "გეპატიჟებით ჩვენს ქორწილში";
export const metadata: Metadata = { title, description, robots: { index: false }, openGraph: { title, description, type: "website" } };

export default function Page() { return <Suspense fallback={<Loading />}><Guest /></Suspense>; }
