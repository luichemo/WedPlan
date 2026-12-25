"use client";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Loading from "@/components/Loading";
import { Cloth, Medallion, Paper } from "@/components/Print";
import { rpc } from "@/lib/supabase";
import { useQuery } from "@/lib/data";
import { mediaUrl } from "@/lib/media";
import { withDefaults, DESIGNS } from "@/lib/content";
import type { Wedding } from "@/lib/types";
import Invitation, { type Props } from "./invitation";
import PasswordGate from "./gate";

type Answer = { state: "not_found" } | { state: "preparing" } | { state: "locked"; names: string; wrong: boolean } | {
  state: "ok"; preview: boolean; w: Props["w"]; content: Wedding["content"]; theme: Wedding["theme"];
  guest: Props["guest"]; bot: string | null; gallery: string[]; wishes: Props["wishes"];
};

/** The password is remembered on this device; private browsing may refuse storage. */
const memory = {
  get: (slug: string) => { try { return localStorage.getItem(`inv_${slug}`); } catch { return null; } },
  set: (slug: string, v: string) => { try { localStorage.setItem(`inv_${slug}`, v); } catch { /* ask again next time */ } },
};
const load = (slug: string, token: string, password: string | null) =>
  rpc<Answer>("get_invitation", { p_slug: slug || null, p_token: token || null, p_password: password });

function Message({ children }: { children: React.ReactNode }) {
  return (
    <Cloth className="grid min-h-svh place-items-center p-6">
      <Medallion className="absolute left-1/2 top-1/2 -z-10 w-[max(760px,110vmin)] -translate-x-1/2 -translate-y-1/2" />
      <Paper className="paper w-full max-w-[340px] px-4 py-12 text-center font-serif text-lg leading-8" width={30}>{children}</Paper>
    </Cloth>
  );
}

export default function Guest() {
  const q = useSearchParams();
  const slug = q.get("s") || "", token = q.get("g") || "";
  const { data, error } = useQuery(() => load(slug, token, memory.get(slug)), [slug, token]);
  const title = data?.state === "ok" ? `${data.w.partner1} & ${data.w.partner2}` : "";
  useEffect(() => { if (title) document.title = title; }, [title]);

  if (!data) return <Loading error={error} />;
  if (data.state === "not_found") return <Message>მოსაწვევი ვერ მოიძებნა. გადაამოწმეთ ბმული.</Message>;
  if (data.state === "preparing") return <Message>მოსაწვევი ჯერ მზადდება</Message>;
  if (data.state === "locked") return (
    <PasswordGate names={data.names} unlock={async (password) => {
      const ok = (await load(slug, token, password)).state === "ok";
      if (ok) memory.set(slug, password);
      return ok;
    }} />
  );
  const { content, theme } = withDefaults(data);
  return (
    <Invitation w={data.w} content={content} theme={theme} design={DESIGNS[theme.design] || DESIGNS.classic} guest={data.guest}
      telegram={data.bot && data.guest ? `https://t.me/${data.bot}?start=${data.guest.token}` : null}
      gallery={data.gallery.map((f) => mediaUrl("gallery", f))} wishes={data.wishes} preview={data.preview} />
  );
}
