const MAP: Record<string, string> = { ა:"a",ბ:"b",გ:"g",დ:"d",ე:"e",ვ:"v",ზ:"z",თ:"t",ი:"i",კ:"k",ლ:"l",მ:"m",ნ:"n",ო:"o",პ:"p",ჟ:"zh",რ:"r",ს:"s",ტ:"t",უ:"u",ფ:"p",ქ:"q",ღ:"gh",ყ:"y",შ:"sh",ჩ:"ch",ც:"ts",ძ:"dz",წ:"ts",ჭ:"ch",ხ:"kh",ჯ:"j",ჰ:"h" };
export function slugify(s: string) {
  return s.toLowerCase().split("").map((c) => MAP[c] ?? c).join("")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 25) || "wedding";
}
export const money = (n: number) => `${Math.round(n || 0).toLocaleString("en-US")}₾`;

/** YYYY-MM-DD in the viewer's own time zone. */
export const isoDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function daysUntil(date?: string | null) {
  if (!date) return null;
  const d = new Date(date + "T00:00:00").getTime() - new Date(new Date().toDateString()).getTime();
  return Math.round(d / 86400000);
}
const MONTHS = ["იანვარი","თებერვალი","მარტი","აპრილი","მაისი","ივნისი","ივლისი","აგვისტო","სექტემბერი","ოქტომბერი","ნოემბერი","დეკემბერი"];
export function geDate(date?: string | null, withYear = true) {
  if (!date) return "";
  const d = new Date(date + "T00:00:00");
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${withYear ? " " + d.getFullYear() : ""}`;
}
export const geTime = (ts: string) => `${geDate(isoDay(new Date(ts)))}, ${new Date(ts).toTimeString().slice(0, 5)}`;

/** Public address of the site. NEXT_PUBLIC_SITE_URL lets a local copy produce links to the live site. */
export function baseUrl() {
  const fixed = process.env.NEXT_PUBLIC_SITE_URL;
  if (fixed) return fixed.replace(/\/+$/, "");
  return typeof window === "undefined" ? "" : window.location.origin + (process.env.NEXT_PUBLIC_BASE_PATH || "");
}
export const inviteUrl = (slug: string) => `${baseUrl()}/w/?s=${slug}`;
export const guestUrl = (token: string) => `${baseUrl()}/w/?g=${token}`;
export const tableUrl = (slug: string) => `${baseUrl()}/w/table/?s=${slug}`;
export const momentsUrl = (slug: string) => `${baseUrl()}/m/?s=${slug}`;

export function saveFile(name: string, data: Blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}
/** Excel-friendly CSV. A guest can type anything as a name, so cells that Excel would run as a formula are made plain text. */
export function saveCSV(name: string, rows: unknown[][]) {
  const cell = (v: unknown) => {
    const s = String(v ?? "");
    return `"${(/^([=@\t\r]|[+-](?!\d))/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
  };
  saveFile(name, new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
}
