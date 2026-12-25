import { Suspense } from "react";
import type { Metadata } from "next";
import Loading from "@/components/Loading";
import TableFinder from "./finder";

export const metadata: Metadata = { title: "იპოვეთ თქვენი მაგიდა", robots: { index: false } };
export default function Page() { return <Suspense fallback={<Loading />}><TableFinder /></Suspense>; }
