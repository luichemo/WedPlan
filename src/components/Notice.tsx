"use client";
import { useEffect, useState } from "react";
import { onNotice } from "@/lib/data";

/** Shows why a change wasn't saved. */
export default function Notice() {
  const [msg, setMsg] = useState("");
  useEffect(() => onNotice(setMsg), []);
  useEffect(() => { if (msg) { const t = setTimeout(() => setMsg(""), 6000); return () => clearTimeout(t); } }, [msg]);
  return msg ? <div role="alert" className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-red-600 px-4 py-3 text-sm text-white shadow-lg">{msg}</div> : null;
}
