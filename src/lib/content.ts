import { isoDay } from "./util";

export type StoryItem = { title: string; text: string; date?: string };
export type TimelineItem = { icon: string; title: string; time: string; place: string; desc: string };
export type Content = {
  intro: string; closing: string; music_url: string;
  story: StoryItem[]; timeline: TimelineItem[];
  dresscode: { style: string; text: string; colors: string; avoid: string; women: string; men: string };
  show_table: boolean;
};
export type Theme = { design: "classic" | "garden" | "midnight" | "blush"; font: "serif" | "sans"; entry: "envelope" | "gates" | "none"; accent: string };

export const DEFAULT_CONTENT: Content = {
  intro: "გეპატიჟებით ჩვენს ქორწილში, რომ ერთად გავიზიაროთ ეს ბედნიერება",
  closing: "სიყვარულით",
  music_url: "",
  story: [],
  timeline: [
    { icon: "⛪", title: "ჯვრისწერა", time: "13:00", place: "", desc: "" },
    { icon: "🍽️", title: "ბანკეტი", time: "19:00", place: "", desc: "" },
  ],
  dresscode: { style: "", text: "", colors: "", avoid: "", women: "", men: "" },
  show_table: true,
};
export const DEFAULT_THEME: Theme = { design: "classic", font: "serif", entry: "envelope", accent: "#9b6b4e" };

/** Saved settings on top of the defaults, so fields added later never come out undefined. */
export const withDefaults = (w: { content: Partial<Content>; theme: Partial<Theme> }) => ({
  content: { ...DEFAULT_CONTENT, ...w.content } as Content, theme: { ...DEFAULT_THEME, ...w.theme } as Theme,
});

export const DESIGNS: Record<Theme["design"], { name: string; bg: string; fg: string; card: string; muted: string }> = {
  classic: { name: "კლასიკური", bg: "#faf6f0", fg: "#3b2f28", card: "#ffffff", muted: "#8a7a6d" },
  garden: { name: "ბაღი", bg: "#f1f4ec", fg: "#2f3b2a", card: "#ffffff", muted: "#6f7d66" },
  midnight: { name: "ღამე", bg: "#0f1f1a", fg: "#efe6d2", card: "#16302a", muted: "#b9ad93" },
  blush: { name: "ვარდისფერი", bg: "#fbf1f1", fg: "#4a2c33", card: "#ffffff", muted: "#9a7480" },
};

export const BUDGET_CATEGORIES = [
  "დარბაზი / ბანკეტი", "ფოტო / ვიდეო", "მუსიკა", "დეკორი / ყვავილები", "კაბა / კოსტიუმი",
  "სილამაზე", "ბეჭდები", "ტორტი", "ტრანსპორტი", "მოსაწვევი / ბეჭდვა", "თაფლობის თვე", "სხვა",
];

export const GROUPS_DEFAULT = ["ოჯახი", "ნათესავები", "მეგობრები", "კოლეგები"];

/** Recommended checklist: months before the wedding. */
export const CHECKLIST_TEMPLATE: { title: string; months: number; priority: "high" | "medium" | "low" }[] = [
  { title: "განსაზღვრეთ ბიუჯეტი", months: 12, priority: "high" },
  { title: "შეადგინეთ სტუმრების სავარაუდო სია", months: 12, priority: "high" },
  { title: "აირჩიეთ თარიღი", months: 12, priority: "high" },
  { title: "დაჯავშნეთ დარბაზი / ლოკაცია", months: 10, priority: "high" },
  { title: "დაჯავშნეთ ეკლესია ჯვრისწერისთვის", months: 10, priority: "high" },
  { title: "აირჩიეთ ფოტოგრაფი და ვიდეოგრაფი", months: 9, priority: "high" },
  { title: "აირჩიეთ მუსიკა / ბენდი", months: 8, priority: "medium" },
  { title: "აირჩიეთ თამადა / წამყვანი", months: 8, priority: "medium" },
  { title: "შეარჩიეთ საქორწილო კაბა", months: 7, priority: "high" },
  { title: "აირჩიეთ ნეფე-დედოფლის მეჯვარეები", months: 6, priority: "medium" },
  { title: "დაგეგმეთ დეკორი და ყვავილები", months: 6, priority: "medium" },
  { title: "შეადგინეთ მოსაწვევი და გამოაქვეყნეთ", months: 4, priority: "high" },
  { title: "დაჯავშნეთ ტორტი", months: 4, priority: "medium" },
  { title: "შეარჩიეთ კოსტიუმი", months: 4, priority: "medium" },
  { title: "იყიდეთ ბეჭდები", months: 3, priority: "high" },
  { title: "დაჯავშნეთ თაფლობის თვე", months: 3, priority: "low" },
  { title: "გაუგზავნეთ მოსაწვევები სტუმრებს", months: 2, priority: "high" },
  { title: "დაჯავშნეთ სტილისტი და ვიზაჟისტი", months: 2, priority: "medium" },
  { title: "ტრანსპორტის ორგანიზება", months: 1, priority: "low" },
  { title: "RSVP პასუხების შეგროვება და შეხსენება", months: 1, priority: "high" },
  { title: "მაგიდების განლაგება", months: 0.5, priority: "high" },
  { title: "საბოლოო სტუმრების რაოდენობა დარბაზს", months: 0.25, priority: "high" },
  { title: "საბოლოო გადახდები მომწოდებლებთან", months: 0.25, priority: "medium" },
];

export function dueFrom(weddingDate: string | null, monthsBefore: number) {
  if (!weddingDate) return null;
  const d = new Date(weddingDate + "T00:00:00");
  d.setDate(d.getDate() - Math.round(monthsBefore * 30.4));
  const today = new Date();
  return isoDay(d < today ? today : d);
}
