import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ქორწილის დამგეგმავი",
  description: "სტუმრები, RSVP, ონლაინ მოსაწვევი, მაგიდები, ბიუჯეტი და ჩეკლისტი — ერთ ადგილას",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ka">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Georgian:wght@300;400;500;600;700&family=Noto+Serif+Georgian:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
