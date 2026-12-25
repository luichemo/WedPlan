"use client";
import { useEffect, useState } from "react";
import { onNotice } from "@/lib/data";

/** Shows why a change wasn't saved. */
export default function Notice() {
  const [msg, setMsg] = useState("");
  useEffect(() => onNotice(setMsg), []);
  useEffect(() => { if (msg) { const t = setTimeout(() => setMsg(""), 6000); return () => clearTimeout(t); } }, [msg]);
  return msg ? <div role="alert" className="fixed inset-x-4 bottom-20 z-50 mx-auto w-fit max-w-md rounded-[10px] bg-ink px-4 py-3 text-sm text-white shadow-lg md:bottom-6">{msg}</div> : null;
}
