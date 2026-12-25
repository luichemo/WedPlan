import { Suspense } from "react";
import type { Metadata } from "next";
import Loading from "@/components/Loading";
import Moments from "./moments";

export const metadata: Metadata = { title: "გაგვიზიარეთ თქვენი კადრები 📸", robots: { index: false } };
export default function Page() { return <Suspense fallback={<Loading />}><Moments /></Suspense>; }
