import { must, sb } from "@/lib/supabase";
import { mutate } from "@/lib/data";
import { wedding } from "@/lib/session";

const between = (v: unknown, d: number) => Math.max(1, Math.min(100, Math.trunc(Number(v || d)) || d));

export const addTables = (f: FormData) => mutate(async () => {
  const wid = wedding().id;
  const { count: n } = await sb.from("tables").select("id", { count: "exact", head: true }).eq("wedding_id", wid);
  await must(sb.from("tables").insert(Array.from({ length: between(f.get("count"), 1) }, (_, i) => ({
    wedding_id: wid, name: `მაგიდა ${(n || 0) + i + 1}`, capacity: between(f.get("capacity"), 10), shape: String(f.get("shape") || "round"),
  }))));
});
export const updateTable = (id: number, name: string, capacity: number) =>
  mutate(() => must(sb.from("tables").update({ name: name.trim() || "მაგიდა", capacity: Math.max(1, Math.trunc(capacity) || 1) }).eq("id", id)));
export const deleteTable = (id: number) => mutate(() => must(sb.from("tables").delete().eq("id", id)));
export const assignGuest = (guestId: number, tableId: number | null) => mutate(() => must(sb.from("guests").update({ table_id: tableId }).eq("id", guestId)));
