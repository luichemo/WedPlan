import { Cake, Camera, Car, Church, Clock, Flower2, Gem, Music, Utensils, Wine, type LucideIcon } from "lucide-react";

/** Icons of the day's schedule. `was` is what older saved schedules hold instead of the key. */
export const DAY_ICONS: Record<string, { Icon: LucideIcon; label: string; was: string[] }> = {
  church: { Icon: Church, label: "ეკლესია", was: ["⛪"] },
  rings: { Icon: Gem, label: "ხელის მოწერა", was: ["💍", "💒"] },
  dinner: { Icon: Utensils, label: "სუფრა", was: ["🍽️", "🍽", "🍴"] },
  toast: { Icon: Wine, label: "ფურშეტი", was: ["🥂", "🍷", "🍾"] },
  music: { Icon: Music, label: "მუსიკა", was: ["🎵", "🎶", "💃", "🎤"] },
  cake: { Icon: Cake, label: "ტორტი", was: ["🎂", "🍰"] },
  photo: { Icon: Camera, label: "ფოტოსესია", was: ["📸", "📷"] },
  car: { Icon: Car, label: "გზა", was: ["🚗", "🚌"] },
  flowers: { Icon: Flower2, label: "ყვავილები", was: ["💐", "🌸"] },
  clock: { Icon: Clock, label: "სხვა", was: [] },
};
export const dayIconKey = (v: string) => (DAY_ICONS[v] ? v : Object.keys(DAY_ICONS).find((k) => DAY_ICONS[k].was.includes(v)) || "clock");

export default function DayIcon({ value, size = 18, className = "" }: { value: string; size?: number; className?: string }) {
  const { Icon } = DAY_ICONS[dayIconKey(value)];
  return <Icon aria-hidden size={size} strokeWidth={1.5} className={className} />;
}
