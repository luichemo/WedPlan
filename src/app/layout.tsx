import type { Metadata, Viewport } from "next";
import { PrintDefs } from "@/components/Print";
import { ThemeWatcher, themeScript } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "ქორწილის დამგეგმავი",
  description: "სტუმრების სია, ონლაინ მოსაწვევი, მაგიდები, ბიუჯეტი და ჩეკლისტი ერთ დაფაზე",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ka" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="font-sans antialiased"><PrintDefs /><ThemeWatcher />{children}</body>
    </html>
  );
}
