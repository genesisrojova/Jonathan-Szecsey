import type { Metadata, Viewport } from "next";
import { Funnel_Display, Hanken_Grotesk } from "next/font/google";
import { cookies } from "next/headers";
import { THEME_BAR, THEME_COOKIE, type Theme } from "@/lib/theme";
import "./globals.css";

const text = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-text", display: "swap" });
const display = Funnel_Display({ subsets: ["latin"], variable: "--font-funnel", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Abundant Harvest Books", template: "%s · Abundant Harvest Books" },
  description: "Bookkeeping and tax records for Abundant Harvest LLC",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  robots: { index: false, follow: false },
};

const getTheme = async (): Promise<Theme> => ((await cookies()).get(THEME_COOKIE)?.value === "dark" ? "dark" : "light");

export async function generateViewport(): Promise<Viewport> {
  return { themeColor: THEME_BAR[await getTheme()], width: "device-width", initialScale: 1, viewportFit: "cover" };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme={await getTheme()} className={`${text.variable} ${display.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
