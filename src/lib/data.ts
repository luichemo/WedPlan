"use client";
import { useEffect, useRef, useState } from "react";

const loaders = new Set<() => Promise<void>>();
/** Reloads everything that is on the screen; resolves when the new data has arrived. */
export const refresh = async () => { await Promise.all([...loaders].map((f) => f())); };

export function useQuery<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [state, set] = useState<{ data?: T; error?: string }>({});
  const latest = useRef(load);
  latest.current = load;
  useEffect(() => {
    let live = true, turn = 0;
    const run = async () => {
      const mine = ++turn;
      try {
        const data = await latest.current();
        if (live && mine === turn) set({ data });
      } catch (e) { if (live && mine === turn) set((s) => ({ ...s, error: (e as Error).message })); }
    };
    run();
    loaders.add(run);
    return () => { live = false; loaders.delete(run); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

let show: (msg: string) => void = () => {};
export const onNotice = (f: (msg: string) => void) => { show = f; };

/** Runs a change, then reloads the screen. A failure is shown to the user instead of breaking the page. */
export async function mutate(change: () => Promise<unknown>) {
  try { await change(); } catch (e) { show((e as Error).message); }
  await refresh();
}
