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
    { icon: "church", title: "ჯვრისწერა", time: "13:00", place: "", desc: "" },
    { icon: "dinner", title: "ბანკეტი", time: "19:00", place: "", desc: "" },
  ],
  dresscode: { style: "", text: "", colors: "", avoid: "", women: "", men: "" },
  show_table: true,
};
export const DEFAULT_THEME: Theme = { design: "classic", font: "serif", entry: "envelope", accent: "#1d3f8f" };

/** Saved settings on top of the defaults, so fields added later never come out undefined. */
export const withDefaults = (w: { content: Partial<Content>; theme: Partial<Theme> }) => ({
  content: { ...DEFAULT_CONTENT, ...w.content } as Content, theme: { ...DEFAULT_THEME, ...w.theme } as Theme,
});

/** Each design is one ink on one paper. `cloth` is the tablecloth the envelope lies on; without it the cloth takes the accent colour. */
export type Design = { name: string; bg: string; fg: string; card: string; muted: string; ink: string; cloth?: string };
export const DESIGNS: Record<Theme["design"], Design> = {
  classic: { name: "კლასიკური", bg: "#f8f9fb", fg: "#1b2438", card: "#ffffff", muted: "#5b6475", ink: "#1d3f8f" },
  garden: { name: "ბაღი", bg: "#f6f9f5", fg: "#1d2b22", card: "#ffffff", muted: "#596a5e", ink: "#2a6142" },
  midnight: { name: "ღამე", bg: "#142a5e", fg: "#f1f4fb", card: "#1b356f", muted: "#b9c4de", ink: "#f1f4fb", cloth: "#142a5e" },
  blush: { name: "ვარდისფერი", bg: "#fdf7f7", fg: "#3a1d20", card: "#ffffff", muted: "#7b5a5d", ink: "#a03440" },
};

export const BUDGET_CATEGORIES = [
  "დარბაზი / ბანკეტი", "ფოტო / ვიდეო", "მუსიკა", "დეკორი / ყვავილები", "კაბა / კოსტიუმი",
  "სილამაზე", "ბეჭდები", "ტორტი", "ტრანსპორტი", "მოსაწვევი / ბეჭდვა", "თაფლობის თვე", "სხვა",
];

export const GROUPS_DEFAULT = ["ოჯახი", "ნათესავები", "მეგობრები", "კოლეგები", "მეზობლები"];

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
