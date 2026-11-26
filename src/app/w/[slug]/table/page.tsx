import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import TableFinder from "./finder";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const w = db.prepare("SELECT partner1,partner2 FROM weddings WHERE slug=? AND published=1").get(slug) as { partner1: string; partner2: string } | undefined;
  if (!w) notFound();
  return <TableFinder slug={slug} names={`${w.partner1} & ${w.partner2}`} />;
}
