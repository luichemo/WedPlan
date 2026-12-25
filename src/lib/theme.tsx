"use client";
import { useEffect, useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

export type ThemeChoice = "system" | "light" | "dark";
const KEY = "theme";
const DARK = "(prefers-color-scheme: dark)";

/** Runs in <head> before the page paints, so a dark page never flashes white. */
export const themeScript = `try{var t=localStorage.getItem("${KEY}");document.documentElement.classList.toggle("dark",t==="dark"||(t!=="light"&&matchMedia("${DARK}").matches))}catch(e){}`;

const listeners = new Set<() => void>();
function read(): ThemeChoice {
  try { const t = localStorage.getItem(KEY); return t === "light" || t === "dark" ? t : "system"; } catch { return "system"; }
}
function apply() {
  const t = read();
  document.documentElement.classList.toggle("dark", t === "dark" || (t === "system" && matchMedia(DARK).matches));
}
function setTheme(t: ThemeChoice) {
  try { if (t === "system") localStorage.removeItem(KEY); else localStorage.setItem(KEY, t); } catch {}
  apply();
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  const storage = (e: StorageEvent) => e.key === KEY && l();
  window.addEventListener("storage", storage);
  return () => { listeners.delete(l); window.removeEventListener("storage", storage); };
}
const useTheme = () => useSyncExternalStore(subscribe, read, () => "system" as ThemeChoice);

/** Follows the system's light and dark while the choice is "system", and other tabs when it changes. */
export function ThemeWatcher() {
  useEffect(() => {
    const mq = matchMedia(DARK);
    mq.addEventListener("change", apply);
    const storage = (e: StorageEvent) => e.key === KEY && apply();
    window.addEventListener("storage", storage);
    return () => { mq.removeEventListener("change", apply); window.removeEventListener("storage", storage); };
  }, []);
  return null;
}

const CHOICES = [["light", Sun, "ღია"], ["dark", Moon, "მუქი"], ["system", Monitor, "სისტემური"]] as const;

/** Light, dark or as the system says. `compact` shows only the icons. */
export function ThemeSwitch({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  const theme = useTheme();
  return (
    <div role="radiogroup" aria-label="თემა" className={`flex gap-0.5 rounded-[10px] bg-raised p-0.5 ${className}`}>
      {CHOICES.map(([k, Icon, label]) => (
        <button key={k} type="button" role="radio" aria-checked={theme === k} title={label} onClick={() => setTheme(k)}
          className={`flex h-7 flex-1 items-center px-2 justify-center gap-1.5 rounded-lg text-[12px] transition-colors ${theme === k ? "bg-surface font-medium text-ink shadow-[0_0_0_1px_var(--line)]" : "text-faint hover:text-ink"}`}>
          <Icon size={14} strokeWidth={1.5} className="shrink-0" /><span className={compact ? "sr-only" : ""}>{label}</span>
        </button>
      ))}
    </div>
  );
}
