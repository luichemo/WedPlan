import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const key = process.env.NEXT_PUBLIC_SUPABASE_KEY || "";

/** Both values are public by design: access is decided by the rules in supabase/migrations. */
export const sb = createClient(url || "http://localhost:54321", key || "not-configured");

export const OFFLINE = url && key ? "სერვერთან კავშირი ვერ დამყარდა. შეამოწმეთ ინტერნეტი და სცადეთ ხელახლა."
  : "Supabase-ის მისამართი და გასაღები არ არის მითითებული — იხ. .env.example.";

type Result<T> = { data: T; error: { message: string } | null };
/** Unwraps a Supabase answer; errors become exceptions with a readable message. */
export async function must<T>(q: PromiseLike<Result<T>>): Promise<NonNullable<T>> {
  const { data, error } = await q;
  if (error) { console.error(error); throw new Error(/fetch|network/i.test(error.message) ? OFFLINE : "ვერ შესრულდა. სცადეთ ხელახლა."); }
  return data as NonNullable<T>;
}
/** Reads every row: the API returns at most 1000 at a time. */
export async function all<T>(page: (from: number, to: number) => PromiseLike<Result<unknown>>): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; ; i += 1000) {
    const rows = (await must(page(i, i + 999))) as T[];
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
}
export const rpc = <T,>(fn: string, args: Record<string, unknown> = {}) => must(sb.rpc(fn, args)) as Promise<T>;

export async function callFunction<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await sb.functions.invoke(name, { body });
  if (error) { console.error(error); throw new Error("ფუნქციამ არ უპასუხა. სცადეთ მოგვიანებით."); }
  return data as T;
}
