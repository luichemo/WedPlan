import crypto from "crypto";
export const token = (n = 16) => crypto.randomBytes(n).toString("base64url");
export const shortId = () => crypto.randomBytes(5).toString("hex").slice(0, 8);

const MAP: Record<string, string> = { ა:"a",ბ:"b",გ:"g",დ:"d",ე:"e",ვ:"v",ზ:"z",თ:"t",ი:"i",კ:"k",ლ:"l",მ:"m",ნ:"n",ო:"o",პ:"p",ჟ:"zh",რ:"r",ს:"s",ტ:"t",უ:"u",ფ:"p",ქ:"q",ღ:"gh",ყ:"y",შ:"sh",ჩ:"ch",ც:"ts",ძ:"dz",წ:"ts",ჭ:"ch",ხ:"kh",ჯ:"j",ჰ:"h" };
export function slugify(s: string) {
  return s.toLowerCase().split("").map((c) => MAP[c] ?? c).join("")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "wedding";
}
export const money = (n: number) => `${Math.round(n || 0).toLocaleString("en-US")}₾`;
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
export function baseUrl() {
  return (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
}
