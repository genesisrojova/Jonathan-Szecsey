import type { Metadata, Viewport } from "next";
import { Funnel_Display, Hanken_Grotesk } from "next/font/google";
import "./globals.css";

const text = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-text", display: "swap" });
const display = Funnel_Display({ subsets: ["latin"], variable: "--font-funnel", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Abundant Harvest Books", template: "%s · Abundant Harvest Books" },
  description: "Bookkeeping and tax records for Abundant Harvest LLC",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#1f5e3b", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${text.variable} ${display.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
